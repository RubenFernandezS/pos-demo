import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { Bill } from '../../models/bill';
import { Concept } from '../../models/concept';
import { paginaVacia } from '../../models/pagina';
import { BillService } from '../../services/bill.service';
import { ConceptService } from '../../services/concept.service';
import { Response } from 'src/app/models/response';
import { AuthService } from 'src/app/services/auth.service';
import { exportarFacturas } from 'src/app/utils/excel';
import { diaCR, haceUnMesCR } from 'src/app/utils/fecha';
import { escaparHtml } from 'src/app/utils/html';
import { mensajeError } from 'src/app/utils/http';

declare var bootstrap: any;

@Component({
    selector: 'app-billing',
    templateUrl: './billing.component.html',
    styleUrls: ['./billing.component.css'],
    standalone: false
})
export class BillingComponent implements OnInit {
  bills = paginaVacia<Bill>();
  loading: boolean = false;
  error: string | null = null;
  userrole: string = '';

  // Filtros de fecha
  startDate: string = '';
  endDate: string = '';
  // Período que muestra la lista; cambia al pulsar Filtrar
  private filtro = { desde: '', hasta: '' };
  private carga?: Subscription;

  // Factura actual para ver detalles o reimprimir
  currentBill: Bill = this.resetBill();

  // Conceptos de la factura actual
  currentConcepts: Concept[] = [];

  // Referencias a los modales
  viewModal: any;
  @ViewChild('viewBillModal') viewBillModal!: ElementRef;

  constructor(
    private billService: BillService,
    private conceptService: ConceptService,
    private authService: AuthService
  ) {
    //this.userrole = authService.userData.role;
    this.userrole = authService.userData?.role || '';
  }

  ngOnInit(): void {
    this.startDate = haceUnMesCR();
    this.endDate = diaCR();
    this.applyDateFilters();
  }

  ngAfterViewInit() {
    // Inicializar el modal de Bootstrap
    this.viewModal = new bootstrap.Modal(this.viewBillModal.nativeElement);
  }

  applyDateFilters(): void {
    this.filtro = { desde: this.startDate, hasta: this.endDate };
    this.loadBills(1);
  }

  loadBills(pagina: number = this.bills.pagina): void {
    this.carga?.unsubscribe();
    this.loading = true;
    this.error = null;

    const { desde, hasta } = this.filtro;
    this.carga = this.billService.get(desde, hasta, pagina).subscribe({
      next: (data) => {
        this.bills = data;
        this.loading = false;
      },
      error: (err) => {
        this.error = mensajeError(err, 'Error al cargar las facturas');
        this.loading = false;
      },
    });
  }

  getClientName(bill: Bill): string {
    return bill.cliente || `Cliente ${bill.idClient}`;
  }

  getProductName(concept: Concept): string {
    return concept.producto || `Producto #${concept.idProduct}`;
  }

  resetBill(): Bill {
    return {
      id: 0,
      idClient: 0,
      date: new Date().toISOString().split('T')[0],
      total: 0,
      status: 1,
      montoEfectivo: 0,
      montoTarjeta: 0,
      montoSinpe: 0,
      noReferenciaTarjeta: 0,
      noReferenciaSinpe: 0,
    };
  }

  // Método para abrir el modal de vista detallada
  openViewModal(bill: Bill): void {
    this.loadConcepts(bill, () => {
      this.currentBill = { ...bill }; // Clonar para evitar referencias directas
      this.viewModal.show();
    });
  }

  // Método para reimprimir una factura
  reprintBill(bill: Bill): void {
    this.loadConcepts(bill, () => this.printTicket(bill));
  }

  // Siempre se piden las líneas de esa factura, para no mostrar las de otra
  private loadConcepts(bill: Bill, listo: () => void): void {
    this.error = null;
    this.conceptService.getConceptsBill(bill.id).subscribe({
      next: (concepts) => {
        this.currentConcepts = concepts;
        listo();
      },
      error: (err) => {
        this.error = mensajeError(
          err,
          `Error al cargar los productos de la factura #${bill.id}`
        );
      },
    });
  }

  // Método para imprimir el ticket
  private printTicket(bill: Bill): void {
    const ticketContent = this.generateTicketHTML(bill);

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

            // Cerrar el modal si está abierto
            if (
              this.viewModal &&
              this.viewModal._element.classList.contains('show')
            ) {
              this.viewModal.hide();
            }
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
  private generateTicketHTML(bill: Bill): string {
    // Obtener la fecha y hora actual
    const now = new Date();
    const dateStr = now.toLocaleDateString();
    const timeStr = now.toLocaleTimeString();

    // Fecha de la factura formateada
    const billDateStr = new Date(bill.date).toLocaleDateString();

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
          <div>Fecha: ${billDateStr} Hora: ${timeStr}</div>
          <div>Comprobante #: ${bill.id}</div>
          <div>Reimpresión - ${dateStr} ${timeStr}</div>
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

    // Agregar los productos si tenemos conceptos disponibles
    if (this.currentConcepts && this.currentConcepts.length > 0) {
      this.currentConcepts.forEach((concept) => {
        const productName = escaparHtml(this.getProductName(concept));
        ticketHTML += `
          <tr>
            <td>${concept.quantity}</td>
            <td>${productName}</td>
            <td>₡${concept.price.toFixed(2)}</td>
            <td>₡${concept.subTotal.toFixed(2)}</td>
          </tr>
        `;
      });
    } else {
      ticketHTML += `
        <tr>
          <td colspan="4" style="text-align: center;">No hay detalles disponibles</td>
        </tr>
      `;
    }

    ticketHTML += `
          </tbody>
        </table>

        <div class="total-row">
          <div style="display: flex; justify-content: space-between;">
            <span>TOTAL:</span>
            <span>₡${bill.total.toFixed(2)}</span>
          </div>
        </div>
    `;

    // Agregar información de pago
    ticketHTML += `
        <div class="payment-info">
          <div style="font-weight: bold;">Forma de Pago:</div>
    `;

    // Mostrar los diferentes métodos de pago
    if (bill.montoEfectivo > 0) {
      ticketHTML += `<div>Efectivo: ₡${bill.montoEfectivo.toFixed(2)}</div>`;
    }
    if (bill.montoTarjeta > 0) {
      ticketHTML += `<div>Tarjeta: ₡${bill.montoTarjeta.toFixed(2)}</div>`;
      ticketHTML += `<div>Ref. Tarjeta: ${bill.noReferenciaTarjeta}</div>`;
    }
    if (bill.montoSinpe > 0) {
      ticketHTML += `<div>Sinpe: ₡${bill.montoSinpe.toFixed(2)}</div>`;
      ticketHTML += `<div>Ref. Sinpe: ${bill.noReferenciaSinpe}</div>`;
    }

    ticketHTML += `
      </div>

      <div class="client-info">
        <div style="font-weight: bold;">Datos del Cliente:</div>
    `;

    // Mostrar información del cliente
    if (bill.cliente) {
      ticketHTML += `<div>Nombre: ${escaparHtml(bill.cliente)}</div>`;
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

  // Anular pide el motivo; activar, solo confirmación
  confirmChangeStatus(bill: Bill): void {
    if (bill.status === 1) {
      const motivo = prompt(`Motivo para anular la factura #${bill.id}:`);
      if (motivo === null) return;
      if (!motivo.trim()) {
        alert('Debe indicar el motivo de la anulación');
        return;
      }
      this.changeStatus(this.billService.anular(bill.id, motivo));
    } else if (confirm(`¿Está seguro que desea activar la factura #${bill.id}?`)) {
      this.changeStatus(this.billService.activar(bill.id));
    }
  }

  private changeStatus(peticion: Observable<Response<Bill>>): void {
    this.loading = true;

    peticion.subscribe({
      next: (response) => {
        this.loading = false;
        alert(response.message);
        this.loadBills(); // Recargar la lista de facturas
      },
      error: (err) => {
        this.loading = false;
        this.error = mensajeError(
          err,
          'Error al cambiar el estado de la factura'
        );
      },
    });
  }

  exportToExcel(): void {
    const { desde, hasta } = this.filtro;
    this.billService.exportar(desde, hasta).subscribe({
      next: (bills) => exportarFacturas(bills, desde, hasta),
      error: (err) => {
        this.error = mensajeError(err, 'Error al exportar las facturas');
      },
    });
  }
}
