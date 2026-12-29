import {
  Component,
  ElementRef,
  OnInit,
  ViewChild,
  OnDestroy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Observable, Subscription } from 'rxjs';
import { Category } from 'src/app/models/category';
import { CategoryService } from 'src/app/services/category.service';
import { Product } from 'src/app/models/product';
import { ProductService } from 'src/app/services/product.service';
import { ClientService } from 'src/app/services/client.service';
import { BillService } from 'src/app/services/bill.service';
import { ConceptService } from 'src/app/services/concept.service';
import { Concept } from 'src/app/models/concept';
import { Bill } from 'src/app/models/bill';
import { Client } from 'src/app/models/client';
import { CierrecajaService } from 'src/app/services/cierrecaja.service';
import { CierreCaja } from 'src/app/models/cierreCaja';

declare var bootstrap: any;

@Component({
  selector: 'app-pos',
  templateUrl: './pos.component.html',
  styleUrls: ['./pos.component.css'],
})
export class PosComponent implements OnInit, OnDestroy {
  public lstCategory: Category[] = [];
  public lstProduct: Product[] = [];
  public lstClient: Client[] = [];
  public lstProductFilter: Product[] = [];
  public concepts: Concept[] = [];
  private bills: Bill[] = [];
  public client: Client = this.resetClient();
  public selectedClientId: number = 1;
  //private cierreCaja: CierreCaja = this.initCierreCaja();
  public horaApertura: Date = new Date();
  public fecha: string = '';
  public bill: Bill = this.getBill();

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
  private cajaSubscription!: Subscription;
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
  public datosCierreTemporal: any = null; // Para almacenar datos de cierre temporalmente

  public error: string | null = null;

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
    private conceptServices: ConceptService,
    private cierreCajaServices: CierrecajaService
  ) {
    this.getClient();
  }

  ngOnInit() {
    this.getCategory();
    this.getProduct();
    this.getClient();
    this.client = this.resetClient();
    this.selectedClientId = 1;

    // Suscribirse al estado de la caja desde el servicio
    this.cajaSubscription = this.cierreCajaServices.cajaState$.subscribe(
      (state) => {
        if (state) {
          this.caja = state.estado;
          if (state.fechaHoraApertura) {
            this.horaApertura = state.fechaHoraApertura; // Actualizar la hora de apertura
          }
          // Actualizar el monto de apertura desde el estado guardado
          if (state.montoApertura) {
            this.montoApertura = state.montoApertura;
          }
        } else {
          this.caja = false;
        }
      }
    );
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
  }

  ngOnDestroy() {
    // Desuscribirse para evitar memory leaks
    if (this.cajaSubscription) {
      this.cajaSubscription.unsubscribe();
    }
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

  private getCategory() {
    this.categoryServices.get().subscribe((c) => {
      if (c.length === 0) {
        console.log('No hay categorias');
      } else {
        this.lstCategory = c;
      }
    });
  }

  private getProduct() {
    this.productServices.get().subscribe((p) => {
      if (p.length === 0) {
        console.log('No hay productos');
      } else {
        this.lstProduct = p.filter((prod) => prod.status === 1);
        this.lstProductFilter = this.lstProduct.filter(
          (p) => p.idCategory === 1 && p.status === 1
        ); // Initialize lstProductFilter with all products
      }
    });
  }
  private getClient() {
    this.clientServices.get().subscribe((c) => {
      if (c.length === 0) {
        console.log('No hay clientes');
      } else {
        this.lstClient = c.filter((client) => client.status === 1);
      }
    });
  }

  public getBill(): Bill {
    const now = new Date();
    const dateWithOffset = now.toISOString().replace('Z', '-06:00');

    let billNew = {
      id: 0,
      idClient: this.client ? this.client.id : 1,
      date: dateWithOffset,
      total: this.total,
      status: 1,
      montoEfectivo: this.montoEfectivo,
      montoTarjeta: this.montoTarjeta,
      montoSinpe: this.montoSinpe,
      noReferenciaTarjeta: this.referenciaTarjeta,
      noReferenciaSinpe: this.referenciaSinpe,
    };
    return billNew;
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
    if (this.montoApertura < 0) {
      alert('El monto de apertura debe ser mayor o igual a 0');
      return;
    }

    // Abrir la caja con el monto especificado
    this.cierreCajaServices.toggleCaja(true, this.montoApertura);

    // Obtenemos el estado actual de la caja desde el servicio para sincronizar
    const cajaState = this.cierreCajaServices.getCajaState();

    // Actualizamos nuestra variable local con la fecha de apertura del servicio
    if (cajaState && cajaState.fechaHoraApertura) {
      this.horaApertura = cajaState.fechaHoraApertura;
    }

    // Si estamos abriendo la caja, establecer cliente por defecto
    this.selectedClientId = 1; // Opción por defecto
    this.client = this.resetClient();

    // Cerrar el modal de apertura
    this.abrirCajaModal.hide();
  }

  public closeCaja() {
    this.fechaHoraCierre = new Date();

    // Obtener la hora de apertura directamente del servicio
    const cajaState = this.cierreCajaServices.getCajaState();
    const horaApertura = cajaState?.fechaHoraApertura || new Date();
    const montoApertura = cajaState?.montoApertura || 0;

    this.billServices.get().subscribe({
      next: (data) => {
        // Guardamos todas las facturas
        this.bills = data;

        // Filtramos las facturas que están entre la hora de apertura y cierre
        const billsInRange = this.bills.filter((bill) => {
          // Convertimos la fecha de la factura a objeto Date si es un string
          const billDate =
            typeof bill.date === 'string' ? new Date(bill.date) : bill.date;

          // Verificamos que la fecha de la factura esté entre horaApertura y horaCierre
          return billDate >= horaApertura && billDate <= this.fechaHoraCierre;
        });

        // Calculamos el total solamente de las facturas dentro del rango
        let sumaTotal = 0;
        let sumaEfectivo = 0;
        let sumaTarjeta = 0;
        let sumaSinpe = 0;

        billsInRange.forEach((bill) => {
          sumaTotal += bill.total;

          // Sumamos los montos por tipo de pago
          sumaEfectivo += bill.montoEfectivo || 0;
          sumaTarjeta += bill.montoTarjeta || 0;
          sumaSinpe += bill.montoSinpe || 0;
        });

        this.totalBills = sumaTotal;
        this.cantidadTickets = billsInRange.length;
        this.totalEfectivo = sumaEfectivo;
        this.totalTarjeta = sumaTarjeta;
        this.totalSinpe = sumaSinpe;

        // Ahora que tenemos el total filtrado, creamos el objeto cierreCaja
        // Para el backend, enviamos la fecha en UTC sin offset
        // El backend se encargará de la conversión a la zona horaria local
        const cierreCaja = {
          id: 0,
          horaApertura: this.horaApertura,
          horaCierre: this.fechaHoraCierre,
          total: this.totalBills,
          montoEfectivo: sumaEfectivo,
          montoTarjeta: sumaTarjeta,
          montoSinpe: sumaSinpe,
          totalTiquetes: billsInRange.length,
          montoApertura: montoApertura,
        };

        // Guardamos temporalmente los datos del cierre
        this.datosCierreTemporal = cierreCaja;

        // Mostramos el modal de cierre de caja en lugar de procesar directamente
        this.cierreCajaModal.show();
      },
      error: (err) => {
        alert('Error al obtener las Facturas');
        this.error = 'Error al obtener las Facturas';
      },
    });
  }

  public addProductToBill(product: Product) {
    // Buscar si el producto ya está en la factura
    const existingItem = this.concepts.find(
      (item) => item.idProduct === product.id
    );

    if (existingItem) {
      // Si el producto ya está en la factura, incrementar la cantidad
      this.increaseQuantity(existingItem);
    } else {
      // Si el producto no está en la factura, agregarlo
      let newItem: Concept = {
        id: 0,
        idBill: 0,
        idProduct: product.id,
        quantity: 1,
        price: product.price,
        subtotal: product.price,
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

  public updateQuantity(event: any, item: Concept) {
    item.quantity = event.target.value;
    item.subtotal = item.quantity * item.price;
    this.calculateTotal();
  }

  public increaseQuantity(item: Concept) {
    item.quantity++;
    item.subtotal = item.quantity * item.price;
    this.calculateTotal();
  }

  public decreaseQuantity(item: Concept) {
    if (item.quantity > 1) {
      item.quantity--;
      item.subtotal = item.quantity * item.price;
      this.calculateTotal();
    }
  }

  public removeItem(index: number) {
    this.concepts.splice(index, 1);
    this.calculateTotal();
  }

  private calculateTotal() {
    this.total = this.concepts.reduce((sum, item) => sum + item.subtotal, 0);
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
    return (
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
    if (!this.validatePayment()) {
      return;
    }

    // Ajustar los montos según el método de pago seleccionado cuando no se divide el monto
    if (!this.dividirMonto) {
      if (this.efectivo) {
        this.montoEfectivo = this.total;
        this.montoTarjeta = 0;
        this.montoSinpe = 0;
      } else if (this.tarjeta) {
        this.montoEfectivo = 0;
        this.montoTarjeta = this.total;
        this.montoSinpe = 0;
      } else if (this.sinpe) {
        this.montoEfectivo = 0;
        this.montoTarjeta = 0;
        this.montoSinpe = this.total;
      }
    }

    let bill: Bill = this.getBill();

    this.billServices.post(bill).subscribe({
      next: (data) => {
        this.bill = data;
        this.concepts.forEach((element) => {
          element.idBill = data.id;
          this.conceptServices.post(element).subscribe({
            next: () => {},
            error: (err) => {
              alert('Error al guardar concepto ' + element.id);
              this.error = 'Error al guardar el concepto ' + element.id;
            },
          });
        });
      },
      error: (err) => {
        alert('Error al guardar la Factura');
        this.error = 'Error al guardar la Factura';
      },
    });

    // Cerrar el modal después de procesar
    this.billModal.hide();

    setTimeout(() => {
      this.printModal.show();
    }, 300);
  }

  public closeAndClear() {
    this.printModal.hide();
    this.clearBill();

    this.sale = true;
    setTimeout(() => {
      this.sale = false;
    }, 3000);
  }

  private clearBill(): void {
    // Reiniciar lista de conceptos
    this.concepts = [];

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
    // Reiniciar el cliente actual
    if (!this.client) {
      this.client = this.resetClient();
    }
    this.clientModal.show();
  }

  // Método para guardar cliente
  public saveClient(client: Client): void {
    this.client.id = 0;
    this.clientServices.post(client).subscribe({
      next: (data: Client) => {
        this.getClient();
        this.client = data;
        this.selectedClientId = data.id;

        // Cerrar el modal
        this.clientModal.hide();
      },
      error: (err) => {
        alert('Error al guardar el cliente');
        this.error = 'Error al guardar el cliente';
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
          <div>Comprobante #: ${this.bill.id}</div>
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
      const productName = this.getProductName(concept.idProduct);
      ticketHTML += `
        <tr>
          <td>${concept.quantity}</td>
          <td>${productName}</td>
          <td>₡${concept.price.toFixed(2)}</td>
          <td>₡${concept.subtotal.toFixed(2)}</td>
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
        ticketHTML += `<div>Nombre: ${this.client.name}</div>`;
      }
      if (this.client.cedula) {
        ticketHTML += `<div>Cédula: ${this.client.cedula}</div>`;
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
    if (!this.datosCierreTemporal) {
      console.error('No hay datos de cierre para procesar');
      return;
    }

    // Guardamos el cierre de caja en la base de datos
    this.cierreCajaServices.post(this.datosCierreTemporal).subscribe({
      next: (response) => {
        // Cerramos el modal
        this.cierreCajaModal.hide();
        // Cambiamos el estado de la caja después de haber procesado los datos
        this.cierreCajaServices.toggleCaja(false);
      },
      error: (err) => {
        console.error('Error al guardar el cierre de caja', err);
        alert('Error al guardar el cierre de caja');
        this.error = 'Error al guardar el cierre de caja';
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
