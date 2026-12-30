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
import { mensajeError } from 'src/app/utils/http';

declare var bootstrap: any;

const redondear = (monto: number) => Math.round(monto * 100) / 100;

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
  public concepts: Concept[] = [];
  public client: Client = this.resetClient();
  public selectedClientId: number = 1;
  public newClient: Client = this.resetClient(); // El del formulario
  public guardandoCliente: boolean = false;
  //private cierreCaja: CierreCaja = this.initCierreCaja();
  public horaApertura: Date = new Date();
  public fecha: string = '';
  public bill: Bill | null = null; // Última factura cobrada
  public procesando: boolean = false;
  // Identifica este cobro: si se reintenta, el servidor no lo duplica
  private claveVenta: string | null = null;

  public total: number = 0;
  public cambio: number = 0;
  public referenciaTarjeta: number = 0;
  public referenciaSinpe: number = 0;
  public montoEfectivo: number = 0;
  public montoTarjeta: number = 0;
  public montoSinpe: number = 0;
  public totalBills: number = 0;
  public montoApertura: number = 0; // Nuevo campo para el monto de apertura

  public caja: boolean = false;
  public efectivo: boolean = true;
  public tarjeta: boolean = false;
  public sinpe: boolean = false;
  public dividirMonto: boolean = false;
  public sale: boolean = false;

  public fechaHoraCierre: Date = new Date(); // Para almacenar la hora de cierre
  public cantidadTickets: number = 0; // Cantidad de tickets en el período
  public totalEfectivo: number = 0; // Total de ventas en efectivo
  public totalTarjeta: number = 0; // Total de ventas con tarjeta
  public totalSinpe: number = 0; // Total de ventas con Sinpe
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
    private cierreCajaServices: CierrecajaService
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
    alert(mensajeError(err, contexto));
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

    // La venta ya está cobrada: al cerrar el aviso, de la forma que sea, se
    // vacía el carrito para no cobrarla otra vez
    this.printConfirmModal.nativeElement.addEventListener(
      'hidden.bs.modal',
      () => this.finishSale()
    );
  }

  public openBillModal(): void {
    // Inicializar con el total en efectivo
    this.montoEfectivo = this.total;
    this.montoTarjeta = 0;
    this.montoSinpe = 0;
    this.cambio = this.total; // Inicializar el cambio con el total
    this.billModal.show();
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
      next: (c) => (this.lstCategory = c),
      error: this.loadError('Error al cargar las categorías'),
    });
  }

  private getProduct() {
    this.productServices.get().subscribe({
      next: (p) => {
        this.lstProduct = p.filter((prod) => prod.status === 1);
        this.filter(1);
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
      noReferenciaTarjeta: this.referenciaTarjeta || 0,
      noReferenciaSinpe: this.referenciaSinpe || 0,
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

  public filter(id: number) {
    this.lstProductFilter = this.lstProduct.filter(
      (p) => p.idCategory === id && p.status === 1
    );
  }

  // Modificar para que realmente abra la caja después de cerrar el modal
  public openCaja() {
    // Validar que el monto sea un número positivo
    if (this.montoApertura == null || this.montoApertura < 0) {
      alert('El monto de apertura debe ser mayor o igual a 0');
      return;
    }

    this.cierreCajaServices.abrir(this.montoApertura).subscribe({
      next: (caja) => {
        this.setCaja(caja);
        this.caja = true;
        this.selectedClientId = 1;
        this.client = this.resetClient();
        this.abrirCajaModal.hide();
      },
      error: (err) => {
        this.showError('Error al abrir la caja', err);
        this.loadCaja();
      },
    });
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
        this.cierreCajaModal.show();
      },
      error: (err) => this.showError('Error al consultar la caja', err),
    });
  }

  public addProductToBill(product: Product) {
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

  public changeEfectivo() {
    this.efectivo = true;
    this.tarjeta = false;
    this.sinpe = false;
  }
  public changeTarjeta() {
    this.efectivo = false;
    this.tarjeta = true;
    this.sinpe = false;
  }
  public changeSinpe() {
    this.efectivo = false;
    this.tarjeta = false;
    this.sinpe = true;
  }

  public get montoFaltante(): number {
    return redondear(
      this.total - (this.montoEfectivo + this.montoSinpe + this.montoTarjeta)
    );
  }

  // Método para actualizar el monto efectivo
  public updateMontosEfectivo(event: any) {
    const montoIngresado = parseFloat(event.target.value) || 0;
    if (montoIngresado < 0) {
      this.montoEfectivo = 0;
    } else {
      this.montoEfectivo = montoIngresado;
    }
    // No hay restricción de máximo, se mostrará en rojo si excede
  }

  // Método para actualizar el monto Sinpe
  public updateMontosSinpe(event: any) {
    const montoIngresado = parseFloat(event.target.value) || 0;
    if (montoIngresado < 0) {
      this.montoSinpe = 0;
    } else {
      this.montoSinpe = montoIngresado;
    }
    // No hay restricción de máximo, se mostrará en rojo si excede
  }

  // Método para actualizar el monto Tarjeta
  public updateMontosTarjeta(event: any) {
    const montoIngresado = parseFloat(event.target.value) || 0;
    if (montoIngresado < 0) {
      this.montoTarjeta = 0;
    } else {
      this.montoTarjeta = montoIngresado;
    }
    // No hay restricción de máximo, se mostrará en rojo si excede
  }

  // Método para obtener el color del monto por asignar
  public getColorMontoFaltante(): string {
    if (this.montoFaltante > 0) {
      return 'green'; // Falta monto por asignar
    } else if (this.montoFaltante < 0) {
      return 'red'; // Se excedió el monto total
    }
    return 'black'; // Monto exacto
  }

  // Método pay actualizado para validar que el monto sea correcto
  public pay() {
    if (this.procesando) {
      return;
    }

    // Ajustar los montos según el método de pago seleccionado cuando no se divide el monto
    if (!this.dividirMonto) {
      this.montoEfectivo = this.efectivo ? this.total : 0;
      this.montoTarjeta = this.tarjeta ? this.total : 0;
      this.montoSinpe = this.sinpe ? this.total : 0;
    }

    if (!this.validatePayment()) {
      return;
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
    this.clearBill();

    this.sale = true;
    setTimeout(() => {
      this.sale = false;
    }, 3000);
  }

  private clearBill(): void {
    // Reiniciar lista de conceptos
    this.concepts = [];
    this.claveVenta = null;

    // Reiniciar montos
    this.total = 0;
    this.montoEfectivo = 0;
    this.montoTarjeta = 0;
    this.montoSinpe = 0;

    // Reiniciar datos de pago
    this.referenciaTarjeta = 0;
    this.referenciaSinpe = 0;
    this.cambio = 0;

    // Reiniciar modo de pago
    this.dividirMonto = false;
    this.efectivo = true;
    this.tarjeta = false;
    this.sinpe = false;

    this.getCategory();
    this.getProduct();

    this.selectedClientId = 1;
    this.client = this.resetClient();
  }

  public validatePayment(): boolean {
    if (
      this.efectivo &&
      !this.dividirMonto &&
      !(this.cambio >= this.total)
    ) {
      alert('El monto recibido no cubre el total de la factura');
      return false;
    }

    // Validar que no se esté excediendo el total
    if (this.montoFaltante < 0) {
      alert('El monto total ingresado excede el total de la factura');
      return false;
    }

    // Validar que se haya asignado todo el monto
    if (this.montoFaltante > 0) {
      console.error('Aún falta monto por asignar');
      alert('Debe asignar el monto total de la factura');
      return false;
    }

    // Validar número de referencia de tarjeta si se usa ese método de pago
    if (!this.dividirMonto && this.tarjeta) {
      if (!this.referenciaTarjeta || this.referenciaTarjeta === 0) {
        alert(
          'Debe ingresar un número de referencia válido para el pago con tarjeta'
        );
        return false;
      }
    }

    // Validar número de referencia de Sinpe si se usa ese método de pago
    if (!this.dividirMonto && this.sinpe) {
      if (!this.referenciaSinpe || this.referenciaSinpe === 0) {
        alert(
          'Debe ingresar un número de referencia válido para el pago con Sinpe'
        );
        return false;
      }
    }

    // Validar números de referencia en pago dividido
    if (this.dividirMonto) {
      // Validar referencia de tarjeta si hay monto asignado
      if (
        this.montoTarjeta > 0 &&
        (!this.referenciaTarjeta || this.referenciaTarjeta === 0)
      ) {
        alert(
          'Debe ingresar un número de referencia válido para el pago con tarjeta'
        );
        return false;
      }

      // Validar referencia de Sinpe si hay monto asignado
      if (
        this.montoSinpe > 0 &&
        (!this.referenciaSinpe || this.referenciaSinpe === 0)
      ) {
        alert(
          'Debe ingresar un número de referencia válido para el pago con Sinpe'
        );
        return false;
      }
    }
    // Si pasa todas las validaciones
    return true;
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

  //Imprimir
  public printTicket(): void {
    const ticketContent = this.generateTicketHTML();

    // Crear un iframe oculto para la impresión
    const printIframe = document.createElement('iframe');
    printIframe.style.position = 'absolute';
    printIframe.style.top = '-9999px';
    printIframe.style.left = '-9999px';
    document.body.appendChild(printIframe);

    // Escribir el contenido del ticket en el iframe
    const iframeDoc =
      printIframe.contentDocument || printIframe.contentWindow?.document;
    if (iframeDoc) {
      iframeDoc.open();
      iframeDoc.write(ticketContent);
      iframeDoc.close();

      // Esperar a que se carguen los estilos e imágenes
      setTimeout(() => {
        try {
          // Imprimir el contenido del iframe
          printIframe.contentWindow?.print();

          // Eliminar el iframe después de la impresión
          setTimeout(() => {
            document.body.removeChild(printIframe);

            // Cerrar el modal y limpiar la factura
            this.closeAndClear();
          }, 1000);
        } catch (error) {
          console.error('Error al imprimir', error);
          alert('Error al imprimir el ticket');
          document.body.removeChild(printIframe);
        }
      }, 500);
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
          <td>₡${concept.price.toFixed(2)}</td>
          <td>₡${concept.subTotal.toFixed(2)}</td>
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
            <span>₡${this.total.toFixed(2)}</span>
          </div>
        </div>
    `;

    // Agregar información de pago
    ticketHTML += `
        <div class="payment-info">
          <div style="font-weight: bold;">Forma de Pago:</div>
    `;

    if (this.dividirMonto) {
      // Si el pago es dividido
      if (this.montoEfectivo > 0) {
        ticketHTML += `<div>Efectivo: ₡${this.montoEfectivo.toFixed(2)}</div>`;
      }
      if (this.montoTarjeta > 0) {
        ticketHTML += `<div>Tarjeta: ₡${this.montoTarjeta.toFixed(2)}</div>`;
        ticketHTML += `<div>Ref. Tarjeta: ${this.referenciaTarjeta}</div>`;
      }
      if (this.montoSinpe > 0) {
        ticketHTML += `<div>Sinpe: ₡${this.montoSinpe.toFixed(2)}</div>`;
        ticketHTML += `<div>Ref. Sinpe: ${this.referenciaSinpe}</div>`;
      }
    } else {
      // Si el pago es con un solo método
      if (this.efectivo) {
        ticketHTML += `
          <div>Efectivo</div>
          <div>Monto: ₡${this.cambio.toFixed(2)}</div>
          <div>Cambio: ₡${(this.cambio - this.total).toFixed(2)}</div>
        `;
      } else if (this.tarjeta) {
        ticketHTML += `
          <div>Tarjeta</div>
          <div>Ref: ${this.referenciaTarjeta}</div>
        `;
      } else if (this.sinpe) {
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
    this.cierreCajaServices.cerrar(this.versionCaja).subscribe({
      next: () => {
        this.cierreCajaModal.hide();
        this.caja = false;
      },
      error: (err) => {
        // Si hubo ventas nuevas, se muestra el resumen actualizado
        this.showError('Error al guardar el cierre de caja', err);
        this.closeCaja();
      },
    });
  }

  // Método para imprimir el cierre de caja
  public printCierreCaja(): void {
    const ticketContent = this.generateCierreCajaHTML();

    // Crear un iframe oculto para la impresión
    const printIframe = document.createElement('iframe');
    printIframe.style.position = 'absolute';
    printIframe.style.top = '-9999px';
    printIframe.style.left = '-9999px';
    document.body.appendChild(printIframe);

    // Escribir el contenido del ticket en el iframe
    const iframeDoc =
      printIframe.contentDocument || printIframe.contentWindow?.document;
    if (iframeDoc) {
      iframeDoc.open();
      iframeDoc.write(ticketContent);
      iframeDoc.close();

      // Esperar a que se carguen los estilos e imágenes
      setTimeout(() => {
        try {
          // Imprimir el contenido del iframe
          printIframe.contentWindow?.print();

          // Eliminar el iframe después de la impresión
          setTimeout(() => {
            document.body.removeChild(printIframe);
          }, 1000);
        } catch (error) {
          alert('Error al imprimir el cierre de caja');
          document.body.removeChild(printIframe);
        }
      }, 500);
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
    const efectivoEsperado = this.totalEfectivo + this.montoApertura;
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
          <span>₡${this.montoApertura.toFixed(2)}</span>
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
          <span>₡${this.totalEfectivo.toFixed(2)}</span>
        </div>
        <div class="info-row">
          <span>Ingreso Tarjeta:</span>
          <span>₡${this.totalTarjeta.toFixed(2)}</span>
        </div>
        <div class="info-row">
          <span>Ingreso Sinpe:</span>
          <span>₡${this.totalSinpe.toFixed(2)}</span>
        </div>
        <div class="info-row total-row">
          <span>Total Ventas:</span>
          <span>₡${this.totalBills.toFixed(2)}</span>
        </div>
      </div>

      <div class="separator"></div>

      <div class="section">
        <div class="info-row">
          <span>Efectivo Esperado:</span>
          <span>₡${efectivoEsperado.toFixed(2)}</span>
        </div>
        <div class="info-row">
          <span>Tarjeta Esperado:</span>
          <span>₡${this.totalTarjeta.toFixed(2)}</span>
        </div>
        <div class="info-row">
          <span>Sinpe Esperado:</span>
          <span>₡${this.totalSinpe.toFixed(2)}</span>
        </div>
        <div class="info-row total-row">
          <span>Total Esperado:</span>
          <span>₡${totalEsperado.toFixed(2)}</span>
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
