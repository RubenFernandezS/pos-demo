import {
  Component,
  ElementRef,
  OnInit,
  ViewChild,
} from '@angular/core';
import { Category } from 'src/app/models/category';
import { CategoryService } from 'src/app/services/category.service';
import { Product } from 'src/app/models/product';
import { ProductService } from 'src/app/services/product.service';
import { ClientService } from 'src/app/services/client.service';
import { BillService } from 'src/app/services/bill.service';
import { Concept } from 'src/app/models/concept';
import { Bill } from 'src/app/models/bill';
import { Venta } from 'src/app/models/venta';
import { Client } from 'src/app/models/client';
import { CierrecajaService } from 'src/app/services/cierrecaja.service';
import { CierreCaja } from 'src/app/models/cierreCaja';
import { escaparHtml } from 'src/app/utils/html';
import { AvisosService } from 'src/app/services/avisos.service';
import { mensajeError } from 'src/app/utils/http';
import { imprimirHtml } from 'src/app/utils/imprimir';
import { colones, redondear } from 'src/app/utils/monto';
import { normalizar } from 'src/app/utils/texto';

declare var bootstrap: any;

type Metodo = 'efectivo' | 'tarjeta' | 'sinpe' | 'dividido';

const SABORES = 6; // Colores de categoría definidos en pos.component.css
const MAX_REFERENCIA = 2147483647; // La API las guarda como entero

@Component({
    selector: 'app-pos',
    templateUrl: './pos.component.html',
    styleUrls: ['./pos.component.css'],
    standalone: false
})
export class PosComponent implements OnInit {
  public lstCategory: Category[] = [];
  public lstProduct: Product[] = [];
  public lstClient: Client[] = [];
  public lstProductFilter: Product[] = [];
  public categoria: number = 0; // 0 = todas
  public buscar: string = '';
  public concepts: Concept[] = [];
  public client: Client = this.resetClient();
  public selectedClientId: number = 1;
  public newClient: Client = this.resetClient(); // El del formulario
  public guardandoCliente: boolean = false;
  public horaApertura: Date = new Date();
  public bill: Bill | null = null; // Última factura cobrada
  public procesando: boolean = false;
  public imprimiendo: boolean = false;
  // Identifica este cobro: si se reintenta, el servidor no lo duplica
  private claveVenta: string | null = null;

  public total: number = 0;
  public readonly metodos: { id: Metodo; nombre: string; icono: string }[] = [
    { id: 'efectivo', nombre: 'Efectivo', icono: 'bi-cash-coin' },
    { id: 'tarjeta', nombre: 'Tarjeta', icono: 'bi-credit-card' },
    { id: 'sinpe', nombre: 'SINPE', icono: 'bi-phone' },
    { id: 'dividido', nombre: 'Dividido', icono: 'bi-layout-split' },
  ];
  public readonly billetes = [1000, 2000, 5000, 10000, 20000];
  public metodo: Metodo = 'efectivo';
  public recibido: number | null = 0; // Efectivo que entrega el cliente
  private contandoBilletes: boolean = false;
  public referenciaTarjeta: number | null = null;
  public referenciaSinpe: number | null = null;
  public montoEfectivo: number = 0;
  public montoTarjeta: number = 0;
  public montoSinpe: number = 0;
  public totalBills: number = 0;
  public montoApertura: number = 0; // Nuevo campo para el monto de apertura

  public caja: boolean = false;
  public cajaConsultada: boolean = false;
  public abriendoCaja: boolean = false;

  public fechaHoraCierre: Date = new Date(); // Para almacenar la hora de cierre
  public cantidadTickets: number = 0; // Cantidad de tickets en el período
  public totalEfectivo: number = 0; // Total de ventas en efectivo
  public totalTarjeta: number = 0; // Total de ventas con tarjeta
  public totalSinpe: number = 0; // Total de ventas con Sinpe
  public efectivoContado: number | null = null;
  public cerrandoCaja: boolean = false;
  private versionCaja: number = 0; // Versión del resumen de cierre mostrado

  public error: string | null = null; // Datos de la pantalla que no cargaron

  // Referencia al modal
  billModal: any;
  @ViewChild('billFormModal') billFormModal!: ElementRef;
  printModal: any;
  @ViewChild('printConfirmModal') printConfirmModal!: ElementRef;
  clientModal: any;
  @ViewChild('clientFormModal') clientFormModal!: ElementRef;
  abrirCajaModal: any;
  @ViewChild('abrirCajaModal') abrirCajaModalRef!: ElementRef; // Referencia al nuevo modal
  cierreCajaModal: any;
  @ViewChild('cierreCajaModal') cierreCajaModalRef!: ElementRef;

  constructor(
    private categoryServices: CategoryService,
    private productServices: ProductService,
    private clientServices: ClientService,
    private billServices: BillService,
    private cierreCajaServices: CierrecajaService,
    private avisos: AvisosService
  ) {}

  ngOnInit() {
    this.getCategory();
    this.getProduct();
    this.getClient();
    this.client = this.resetClient();
    this.selectedClientId = 1;

    localStorage.removeItem('cajaInfo'); // La caja ahora está en el servidor
    this.loadCaja();
  }

  private loadCaja(): void {
    this.cierreCajaServices.actual().subscribe({
      next: (caja) => {
        this.cajaConsultada = true;
        this.caja = caja !== null;
        if (caja) this.setCaja(caja);
      },
      error: (err) => this.showError('Error al consultar la caja', err),
    });
  }

  private setCaja(caja: CierreCaja): void {
    this.horaApertura = new Date(caja.horaApertura);
    this.montoApertura = caja.montoApertura;
    this.cantidadTickets = caja.totalTiquetes;
    this.totalBills = caja.total;
    this.totalEfectivo = caja.montoEfectivo;
    this.totalTarjeta = caja.montoTarjeta;
    this.totalSinpe = caja.montoSinpe;
    this.versionCaja = caja.version;
  }

  private showError(contexto: string, err: any): void {
    this.avisos.error(mensajeError(err, contexto));
  }

  ngAfterViewInit() {
    this.billModal = new bootstrap.Modal(this.billFormModal.nativeElement);
    this.printModal = new bootstrap.Modal(this.printConfirmModal.nativeElement);
    this.clientModal = new bootstrap.Modal(this.clientFormModal.nativeElement);
    this.abrirCajaModal = new bootstrap.Modal(
      this.abrirCajaModalRef.nativeElement
    ); // Inicializar el modal de apertura
    this.cierreCajaModal = new bootstrap.Modal(
      this.cierreCajaModalRef.nativeElement
    );

    // Al abrir, el cursor queda en el primer dato que hay que escribir
    this.billFormModal.nativeElement.addEventListener('shown.bs.modal', () =>
      this.billFormModal.nativeElement.querySelector('#recibido')?.select()
    );
    this.abrirCajaModalRef.nativeElement.addEventListener(
      'shown.bs.modal',
      () =>
        this.abrirCajaModalRef.nativeElement
          .querySelector('#montoApertura')
          ?.select()
    );

    this.cierreCajaModalRef.nativeElement.addEventListener(
      'shown.bs.modal',
      () =>
        this.cierreCajaModalRef.nativeElement
          .querySelector('#efectivoContado')
          ?.focus()
    );

    // La venta ya está cobrada: al cerrar el aviso, de la forma que sea, se
    // vacía el carrito para no cobrarla otra vez
    this.printConfirmModal.nativeElement.addEventListener(
      'hidden.bs.modal',
      () => this.finishSale()
    );
  }

  public openBillModal(): void {
    this.metodo = 'efectivo';
    this.montoEfectivo = 0;
    this.montoTarjeta = 0;
    this.montoSinpe = 0;
    this.referenciaTarjeta = null;
    this.referenciaSinpe = null;
    this.montoExacto();
    this.billModal.show();
  }

  public montoExacto(): void {
    this.recibido = this.total;
    this.contandoBilletes = false;
  }

  // El primer billete reemplaza el monto; los siguientes se suman
  public agregarBillete(valor: number): void {
    this.recibido = (this.contandoBilletes ? this.recibido ?? 0 : 0) + valor;
    this.contandoBilletes = true;
  }

  public get vuelto(): number {
    return redondear((this.recibido ?? 0) - this.total);
  }

  // Método para mostrar el modal de apertura de caja
  public showOpenCajaModal(): void {
    // Inicializamos el monto de apertura en 0 o un valor por defecto
    this.montoApertura = 0;
    this.abrirCajaModal.show();
  }

  private loadError(contexto: string) {
    return (err: any) => (this.error = mensajeError(err, contexto));
  }

  private getCategory() {
    this.categoryServices.get().subscribe({
      next: (c) => (this.lstCategory = c.sort((a, b) => a.id - b.id)),
      error: this.loadError('Error al cargar las categorías'),
    });
  }

  private getProduct() {
    this.productServices.get().subscribe({
      next: (p) => {
        this.lstProduct = p.filter((prod) => prod.status === 1);
        this.filtrar();
      },
      error: this.loadError('Error al cargar los productos'),
    });
  }
  private getClient() {
    this.clientServices.get().subscribe({
      next: (c) =>
        (this.lstClient = c.filter((client) => client.status === 1)),
      error: this.loadError('Error al cargar los clientes'),
    });
  }

  private getVenta(): Venta {
    this.claveVenta ??= crypto.randomUUID();
    return {
      claveVenta: this.claveVenta,
      idClient: this.client ? this.client.id : 1,
      lineas: this.concepts.map(({ idProduct, quantity }) => ({
        idProduct,
        quantity,
      })),
      montoEfectivo: this.montoEfectivo,
      montoTarjeta: this.montoTarjeta,
      montoSinpe: this.montoSinpe,
      noReferenciaTarjeta: (this.montoTarjeta && this.referenciaTarjeta) || 0,
      noReferenciaSinpe: (this.montoSinpe && this.referenciaSinpe) || 0,
    };
  }

  public onClientChange(): void {
    if (this.selectedClientId > 0) {
      // Buscar el cliente seleccionado en la lista
      const selectedClient = this.lstClient.find(
        (c) => c.id === +this.selectedClientId
      );
      if (selectedClient) {
        this.client = selectedClient;
      }
    } else {
      // Si se selecciona la opción "Seleccionar cliente", usar cliente por defecto
      this.client = this.resetClient();
    }
  }

  public elegirCategoria(id: number): void {
    this.categoria = id;
    this.buscar = '';
    this.filtrar();
  }

  // Al escribir se busca en todas las categorías
  public filtrar(): void {
    const texto = normalizar(this.buscar);
    this.lstProductFilter = this.lstProduct.filter((p) =>
      texto
        ? normalizar(p.name).includes(texto)
        : this.categoria === 0 || p.idCategory === this.categoria
    );
  }

  public limpiarBusqueda(): void {
    this.buscar = '';
    this.filtrar();
  }

  // Enter agrega el producto cuando la búsqueda deja uno solo
  public agregarEncontrado(): void {
    const disponibles = this.lstProductFilter.filter((p) => p.stock > 0);
    if (!this.buscar.trim() || disponibles.length !== 1) return;
    this.addProductToBill(disponibles[0]);
    this.limpiarBusqueda();
  }

  public sabor(idCategoria: number): string {
    const i = this.lstCategory.findIndex((c) => c.id === idCategoria);
    return 'sabor-' + (Math.max(i, 0) % SABORES);
  }

  public pocasExistencias(product: Product): boolean {
    return product.stock > 0 && product.stock <= product.stockMinimo;
  }

  public enCuenta(idProduct: number): number {
    return this.concepts.find((c) => c.idProduct === idProduct)?.quantity ?? 0;
  }

  public get cantidadArticulos(): number {
    return this.concepts.reduce((suma, c) => suma + c.quantity, 0);
  }

  public openCaja() {
    if (this.abriendoCaja || this.montoApertura == null || this.montoApertura < 0) {
      return;
    }

    this.abriendoCaja = true;
    this.cierreCajaServices.abrir(this.montoApertura).subscribe({
      next: (caja) => {
        this.abriendoCaja = false;
        this.setCaja(caja);
        this.caja = true;
        this.abrirCajaModal.hide();
      },
      error: (err) => {
        this.abriendoCaja = false;
        this.showError('Error al abrir la caja', err);
        this.loadCaja();
      },
    });
  }

  public get efectivoEsperado(): number {
    return redondear(this.totalEfectivo + this.montoApertura);
  }

  public get contadoValido(): boolean {
    return this.efectivoContado != null && this.efectivoContado >= 0;
  }

  // Lo que sobra (positivo) o falta (negativo) en la caja
  public get diferenciaCaja(): number {
    return redondear((this.efectivoContado ?? 0) - this.efectivoEsperado);
  }

  public get textoDiferencia(): string {
    if (this.diferenciaCaja === 0) return 'Sin diferencia';
    return this.diferenciaCaja < 0 ? 'Faltan' : 'Sobran';
  }

  // Muestra el resumen que calcula el servidor; se cierra al confirmar
  public closeCaja() {
    this.cierreCajaServices.actual().subscribe({
      next: (caja) => {
        if (!caja) {
          this.caja = false;
          return;
        }
        this.setCaja(caja);
        this.fechaHoraCierre = new Date();
        this.efectivoContado = null;
        this.cierreCajaModal.show();
      },
      error: (err) => this.showError('Error al consultar la caja', err),
    });
  }

  public addProductToBill(product: Product) {
    if (!this.caja) {
      if (this.cajaConsultada) this.showOpenCajaModal();
      return;
    }

    // Buscar si el producto ya está en la factura
    const existingItem = this.concepts.find(
      (item) => item.idProduct === product.id
    );

    if (existingItem) {
      // Si el producto ya está en la factura, incrementar la cantidad
      this.setQuantity(existingItem, existingItem.quantity + 1);
    } else {
      // Si el producto no está en la factura, agregarlo
      let newItem: Concept = {
        id: 0,
        idBill: 0,
        idProduct: product.id,
        quantity: 1,
        price: product.price,
        subTotal: product.price,
        status: 1,
      };
      this.concepts.push(newItem);
    }

    this.calculateTotal();
  }

  public getProductName(productId: number): string {
    const product = this.lstProduct.find((p) => p.id === productId);
    return product ? product.name : `Producto #${productId}`;
  }

  // Una cantidad no válida queda en 0 y no deja pagar
  public setQuantity(item: Concept, valor: any) {
    const cantidad = Number(valor);
    item.quantity = Number.isInteger(cantidad) && cantidad > 0 ? cantidad : 0;
    item.subTotal = item.quantity * item.price;
    this.calculateTotal();
  }

  public get cantidadesValidas(): boolean {
    return this.concepts.every(
      (item) => item.quantity > 0 && !this.excedeExistencias(item)
    );
  }

  // Existencias cargadas en pantalla; el servidor las vuelve a comprobar al cobrar
  public getStock(productId: number): number {
    return this.lstProduct.find((p) => p.id === productId)?.stock ?? 0;
  }

  public excedeExistencias(item: Concept): boolean {
    return item.quantity > this.getStock(item.idProduct);
  }

  public removeItem(index: number) {
    this.concepts.splice(index, 1);
    this.calculateTotal();
  }

  private calculateTotal() {
    this.total = redondear(
      this.concepts.reduce((sum, item) => sum + item.subTotal, 0)
    );
    this.claveVenta = null; // Cambió el carrito: es otra venta
  }

  public get montoFaltante(): number {
    return redondear(
      this.total - (this.montoEfectivo + this.montoSinpe + this.montoTarjeta)
    );
  }

  // Al entrar en un campo numérico, lo que se escriba reemplaza el valor
  public seleccionar(evento: Event): void {
    (evento.target as HTMLInputElement).select();
  }

  // Pone en un método lo que falta por asignar
  public asignarResto(campo: 'montoEfectivo' | 'montoTarjeta' | 'montoSinpe') {
    this[campo] = Math.max(0, redondear((this[campo] || 0) + this.montoFaltante));
  }

  // Por qué no se puede cobrar todavía, o null si todo está listo
  public get faltaParaCobrar(): string | null {
    // El servidor pudo rechazar el cobro porque otra caja vendió antes
    if (!this.cantidadesValidas) return 'Corrija las cantidades en la cuenta';

    const conTarjeta = this.metodo === 'tarjeta' || this.montoTarjeta > 0;
    const conSinpe = this.metodo === 'sinpe' || this.montoSinpe > 0;

    if (this.metodo === 'efectivo') {
      return this.vuelto < 0 ? 'Lo recibido no cubre el total' : null;
    }
    if (this.metodo === 'dividido') {
      const montos = [this.montoEfectivo, this.montoTarjeta, this.montoSinpe];
      if (montos.some((m) => m < 0)) return 'Los montos no pueden ser negativos';
      if (this.montoFaltante > 0) return 'Falta asignar parte del total';
      if (this.montoFaltante < 0) return 'Los montos superan el total';
    }
    if (conTarjeta && !this.referenciaValida(this.referenciaTarjeta)) {
      return 'Escriba el número de referencia de la tarjeta';
    }
    if (conSinpe && !this.referenciaValida(this.referenciaSinpe)) {
      return 'Escriba el número de referencia del SINPE';
    }
    return null;
  }

  private referenciaValida(valor: number | null): boolean {
    return (
      Number.isInteger(valor) && valor! > 0 && valor! <= MAX_REFERENCIA
    );
  }

  public referenciaMuyLarga(valor: number | null): boolean {
    return (valor ?? 0) > MAX_REFERENCIA;
  }

  // Al dejar "Dividido" se descartan los montos escritos
  public elegirMetodo(metodo: Metodo): void {
    this.metodo = metodo;
    this.montoEfectivo = this.montoTarjeta = this.montoSinpe = 0;
  }

  public pay() {
    if (this.procesando || this.faltaParaCobrar) {
      return;
    }

    if (this.metodo !== 'dividido') {
      this.montoEfectivo = this.metodo === 'efectivo' ? this.total : 0;
      this.montoTarjeta = this.metodo === 'tarjeta' ? this.total : 0;
      this.montoSinpe = this.metodo === 'sinpe' ? this.total : 0;
    } else {
      // Un campo vacío llega como null
      this.montoEfectivo ||= 0;
      this.montoTarjeta ||= 0;
      this.montoSinpe ||= 0;
    }

    this.procesando = true;
    this.billServices.post(this.getVenta()).subscribe({
      next: (data) => {
        this.procesando = false;
        this.bill = data;
        this.billModal.hide();
        setTimeout(() => {
          this.printModal.show();
        }, 300);
      },
      error: (err) => {
        // El carrito se conserva para corregir y reintentar
        this.procesando = false;
        if (this.metodo !== 'dividido') this.elegirMetodo(this.metodo);
        this.showError('Error al guardar la Factura', err);
        this.getProduct();
        this.loadCaja(); // Un administrador pudo haberla cerrado
      },
    });
  }

  public closeAndClear() {
    this.printModal.hide();
  }

  private finishSale(): void {
    this.productServices.actualizarBajas();
    this.concepts = [];
    this.claveVenta = null;
    this.total = 0;
    this.selectedClientId = 1;
    this.client = this.resetClient();
    this.getCategory();
    this.getProduct();
  }

  resetClient(): Client {
    return {
      id: 1,
      name: '',
      cedula: '',
      phoneNumber: '',
      type: 'Físico',
      email: '',
      address: '',
      status: 1,
    };
  }

  //Agregar Cliente
  // Método para abrir el modal de cliente
  public openClientModal(): void {
    this.newClient = this.resetClient();
    this.clientModal.show();
  }

  // Método para guardar cliente
  public saveClient(client: Client): void {
    if (this.guardandoCliente) return;
    this.guardandoCliente = true;
    this.clientServices.post(client).subscribe({
      next: (data: Client) => {
        this.guardandoCliente = false;
        this.getClient();
        this.client = data;
        this.selectedClientId = data.id;

        // Cerrar el modal
        this.clientModal.hide();
      },
      error: (err) => {
        this.guardandoCliente = false;
        this.showError('Error al guardar el cliente', err);
      },
    });
  }

  // La venta ya está guardada: si la impresión falla, el aviso sigue abierto
  public async printTicket(): Promise<void> {
    if (this.imprimiendo) return;
    this.imprimiendo = true;
    try {
      await imprimirHtml(this.generateTicketHTML());
      this.closeAndClear();
    } catch (error) {
      console.error('Error al imprimir', error);
      this.avisos.error('No se pudo imprimir el tiquete');
    } finally {
      this.imprimiendo = false;
    }
  }

  // Método para generar el HTML del ticket
  private generateTicketHTML(): string {
    // Obtener la fecha y hora actual
    const now = new Date();
    const dateStr = now.toLocaleDateString();
    const timeStr = now.toLocaleTimeString();

    // Crear el encabezado del ticket
    let ticketHTML = `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Ticket de Venta</title>
        <style>
          body {
            font-family: 'Courier New', Courier, monospace;
            width: 80mm; /* Ancho estándar para tickets */
            margin: 0;
            padding: 10px;
            font-size: 12px;
          }
          .ticket-header {
            text-align: center;
            margin-bottom: 10px;
          }
          .company-name {
            font-size: 16px;
            font-weight: bold;
          }
          .ticket-info {
            margin-bottom: 10px;
          }
          .ticket-table {
            width: 100%;
            border-collapse: collapse;
          }
          .ticket-table th, .ticket-table td {
            text-align: left;
            padding: 3px 0;
          }
          .ticket-table th {
            border-bottom: 1px dashed #000;
          }
          .total-row {
            font-weight: bold;
            border-top: 1px dashed #000;
            margin-top: 5px;
            padding-top: 5px;
          }
          .payment-info {
            margin-top: 10px;
            border-top: 1px dashed #000;
            padding-top: 5px;
          }
          .footer {
            margin-top: 10px;
            text-align: center;
            font-size: 10px;
          }
        </style>
      </head>
      <body>
        <div class="ticket-header">
          <div class="company-name"><strong>MiDeleite</strong></div>
          <div>Propietario</div>
          <div>Ced: 0</div>
          <div>Dirección</div>
          <div>Teléfono: 0</div>
          <div>Email: correo@ejemplo.test</div>
        </div>

        <div class="ticket-info">
          <div>Fecha: ${dateStr} Hora: ${timeStr}</div>
          <div>Comprobante #: ${this.bill?.id ?? ''}</div>
        </div>

        <table class="ticket-table">
          <thead>
            <tr>
              <th>Cant.</th>
              <th>Descripción</th>
              <th>Precio</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
    `;

    // Agregar los productos
    this.concepts.forEach((concept) => {
      const productName = escaparHtml(this.getProductName(concept.idProduct));
      ticketHTML += `
        <tr>
          <td>${concept.quantity}</td>
          <td>${productName}</td>
          <td>${colones(concept.price)}</td>
          <td>${colones(concept.subTotal)}</td>
        </tr>
      `;
    });

    // Agregar el total
    ticketHTML += `
          </tbody>
        </table>

        <div class="total-row">
          <div style="display: flex; justify-content: space-between;">
            <span>TOTAL:</span>
            <span>${colones(this.total)}</span>
          </div>
        </div>
    `;

    // Agregar información de pago
    ticketHTML += `
        <div class="payment-info">
          <div style="font-weight: bold;">Forma de Pago:</div>
    `;

    if (this.metodo === 'dividido') {
      // Si el pago es dividido
      if (this.montoEfectivo > 0) {
        ticketHTML += `<div>Efectivo: ${colones(this.montoEfectivo)}</div>`;
      }
      if (this.montoTarjeta > 0) {
        ticketHTML += `<div>Tarjeta: ${colones(this.montoTarjeta)}</div>`;
        ticketHTML += `<div>Ref. Tarjeta: ${this.referenciaTarjeta}</div>`;
      }
      if (this.montoSinpe > 0) {
        ticketHTML += `<div>Sinpe: ${colones(this.montoSinpe)}</div>`;
        ticketHTML += `<div>Ref. Sinpe: ${this.referenciaSinpe}</div>`;
      }
    } else {
      // Si el pago es con un solo método
      if (this.metodo === 'efectivo') {
        ticketHTML += `
          <div>Efectivo</div>
          <div>Monto: ${colones(this.recibido ?? 0)}</div>
          <div>Cambio: ${colones(this.vuelto)}</div>
        `;
      } else if (this.metodo === 'tarjeta') {
        ticketHTML += `
          <div>Tarjeta</div>
          <div>Ref: ${this.referenciaTarjeta}</div>
        `;
      } else if (this.metodo === 'sinpe') {
        ticketHTML += `
          <div>Sinpe</div>
          <div>Ref: ${this.referenciaSinpe}</div>
        `;
      }
    }
    ticketHTML += `
      </div>

      <div class="client-info">
        <div style="font-weight: bold;">Datos del Cliente:</div>
  `;

    // Verificar si hay datos de cliente para mostrar
    if (this.client?.name || this.client?.cedula) {
      if (this.client.name) {
        ticketHTML += `<div>Nombre: ${escaparHtml(this.client.name)}</div>`;
      }
      if (this.client.cedula) {
        ticketHTML += `<div>Cédula: ${escaparHtml(this.client.cedula)}</div>`;
      }
    } else {
      ticketHTML += `<div>Cliente: Consumidor Final</div>`;
    }

    // Agregar pie de página
    ticketHTML += `
        </div>

        <div class="footer">
          <p>¡Gracias por su compra!</p>
        </div>
      </body>
      </html>
    `;

    return ticketHTML;
  }

  // Método para confirmar el cierre después de ver el resumen
  public confirmCierreCaja() {
    if (!this.contadoValido || this.cerrandoCaja) return;
    this.cerrandoCaja = true;
    this.cierreCajaServices.cerrar(this.versionCaja, this.efectivoContado!).subscribe({
      next: () => {
        this.cerrandoCaja = false;
        this.cierreCajaModal.hide();
        this.caja = false;
        this.avisos.exito('Caja cerrada');
      },
      error: (err) => {
        this.cerrandoCaja = false;
        // Si hubo ventas nuevas, se muestra el resumen actualizado
        this.showError('Error al guardar el cierre de caja', err);
        this.closeCaja();
      },
    });
  }

  public async printCierreCaja(): Promise<void> {
    if (this.imprimiendo) return;
    this.imprimiendo = true;
    try {
      await imprimirHtml(this.generateCierreCajaHTML());
    } catch (error) {
      console.error('Error al imprimir', error);
      this.avisos.error('No se pudo imprimir el cierre de caja');
    } finally {
      this.imprimiendo = false;
    }
  }

  // Método para generar el HTML del cierre de caja
  private generateCierreCajaHTML(): string {
    // Formatear fechas
    const formatoFecha = (fecha: Date): string => {
      return fecha.toLocaleString('es-CR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    };

    // Calcular el total esperado en efectivo
    const totalEsperado = this.totalBills + this.montoApertura;

    // Crear el HTML del ticket
    let ticketHTML = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Cierre de Caja</title>
      <style>
        body {
          font-family: 'Courier New', Courier, monospace;
          width: 80mm; /* Ancho estándar para tickets */
          margin: 0;
          padding: 10px;
          font-size: 12px;
        }
        .ticket-header {
          text-align: center;
          margin-bottom: 10px;
        }
        .company-name {
          font-size: 16px;
          font-weight: bold;
        }
        .ticket-title {
          font-size: 14px;
          font-weight: bold;
          text-align: center;
          margin: 10px 0;
          text-decoration: underline;
        }
        .section {
          margin-bottom: 10px;
        }
        .info-row {
          display: flex;
          justify-content: space-between;
          margin: 5px 0;
        }
        .separator {
          border-top: 1px dashed #000;
          margin: 10px 0;
        }
        .total-row {
          font-weight: bold;
        }
        .footer {
          margin-top: 20px;
          text-align: center;
          font-size: 10px;
        }
      </style>
    </head>
    <body>
      <div class="ticket-header">
        <div class="company-name">MiDeleite</div>
        <div>Propietario</div>
        <div>Ced: 0</div>
      </div>

      <div class="ticket-title">CIERRE DE CAJA</div>

      <div class="section">
        <div class="info-row">
          <span>Hora de Apertura:</span>
          <span>${formatoFecha(this.horaApertura)}</span>
        </div>
        <div class="info-row">
          <span>Monto de Apertura:</span>
          <span>${colones(this.montoApertura)}</span>
        </div>
        <div class="info-row">
          <span>Hora de Cierre:</span>
          <span>${formatoFecha(this.fechaHoraCierre)}</span>
        </div>
      </div>

      <div class="separator"></div>

      <div class="section">
        <div class="info-row">
          <span>Cantidad de Tickets:</span>
          <span>${this.cantidadTickets}</span>
        </div>
        <div class="info-row">
          <span>Ingreso Efectivo:</span>
          <span>${colones(this.totalEfectivo)}</span>
        </div>
        <div class="info-row">
          <span>Ingreso Tarjeta:</span>
          <span>${colones(this.totalTarjeta)}</span>
        </div>
        <div class="info-row">
          <span>Ingreso Sinpe:</span>
          <span>${colones(this.totalSinpe)}</span>
        </div>
        <div class="info-row total-row">
          <span>Total Ventas:</span>
          <span>${colones(this.totalBills)}</span>
        </div>
      </div>

      <div class="separator"></div>

      <div class="section">
        <div class="info-row">
          <span>Efectivo Esperado:</span>
          <span>${colones(this.efectivoEsperado)}</span>
        </div>
        ${
          this.contadoValido
            ? `<div class="info-row">
          <span>Efectivo Contado:</span>
          <span>${colones(this.efectivoContado!)}</span>
        </div>
        <div class="info-row total-row">
          <span>${this.textoDiferencia}:</span>
          <span>${colones(Math.abs(this.diferenciaCaja))}</span>
        </div>`
            : ''
        }
        <div class="info-row">
          <span>Tarjeta Esperado:</span>
          <span>${colones(this.totalTarjeta)}</span>
        </div>
        <div class="info-row">
          <span>Sinpe Esperado:</span>
          <span>${colones(this.totalSinpe)}</span>
        </div>
        <div class="info-row total-row">
          <span>Total Esperado:</span>
          <span>${colones(totalEsperado)}</span>
        </div>
      </div>

      <div class="footer">
        <p>Fecha de impresión: ${new Date().toLocaleString('es-CR')}</p>
      </div>
    </body>
    </html>
  `;

    return ticketHTML;
  }
}
