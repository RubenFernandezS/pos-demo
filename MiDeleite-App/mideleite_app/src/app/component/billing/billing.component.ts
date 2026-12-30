import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { firstValueFrom, Observable, Subscription } from 'rxjs';
import { Bill } from '../../models/bill';
import { Concept } from '../../models/concept';
import { paginaVacia } from '../../models/pagina';
import { BillService } from '../../services/bill.service';
import { ConceptService } from '../../services/concept.service';
import { Response } from 'src/app/models/response';
import { AuthService } from 'src/app/services/auth.service';
import { AvisosService } from 'src/app/services/avisos.service';
import { DialogoService } from 'src/app/services/dialogo.service';
import { exportarFacturas } from 'src/app/utils/excel';
import { diaCR, haceUnMesCR } from 'src/app/utils/fecha';
import { escaparHtml } from 'src/app/utils/html';
import { mensajeError } from 'src/app/utils/http';
import { imprimirHtml } from 'src/app/utils/imprimir';
import { encabezadoTiquete, pieTiquete } from 'src/app/utils/tiquete';
import { Negocio } from 'src/app/models/negocio';
import { NegocioService } from 'src/app/services/negocio.service';
import { colones } from 'src/app/utils/monto';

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
    private authService: AuthService,
    private avisos: AvisosService,
    private dialogo: DialogoService,
    private negocioService: NegocioService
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
      noReferenciaTarjeta: null,
      noReferenciaSinpe: null,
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
  private async printTicket(bill: Bill): Promise<void> {
    try {
      const negocio = await firstValueFrom(this.negocioService.get());
      await imprimirHtml(this.generateTicketHTML(bill, negocio));
      this.viewModal.hide();
    } catch (error) {
      console.error('Error al imprimir', error);
      this.avisos.error('No se pudo imprimir el tiquete');
    }
  }

  // Método para generar el HTML del ticket
  private generateTicketHTML(bill: Bill, negocio: Negocio): string {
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
        ${encabezadoTiquete(negocio)}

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
            <td>${colones(concept.price)}</td>
            <td>${colones(concept.subTotal)}</td>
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
            <span>${colones(bill.total)}</span>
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
      ticketHTML += `<div>Efectivo: ${colones(bill.montoEfectivo)}</div>`;
    }
    if (bill.montoTarjeta > 0) {
      ticketHTML += `<div>Tarjeta: ${colones(bill.montoTarjeta)}</div>`;
      ticketHTML += `<div>Ref. Tarjeta: ${escaparHtml(bill.noReferenciaTarjeta)}</div>`;
    }
    if (bill.montoSinpe > 0) {
      ticketHTML += `<div>Sinpe: ${colones(bill.montoSinpe)}</div>`;
      ticketHTML += `<div>Ref. Sinpe: ${escaparHtml(bill.noReferenciaSinpe)}</div>`;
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

        ${pieTiquete(negocio)}
      </body>
      </html>
    `;

    return ticketHTML;
  }

  // Anular pide el motivo; activar, solo confirmación
  async confirmChangeStatus(bill: Bill): Promise<void> {
    if (bill.status === 1) {
      const motivo = await this.dialogo.pedirTexto({
        titulo: `Anular la factura #${bill.id}`,
        mensaje: bill.idCaja
          ? 'Los productos vuelven al inventario.'
          : undefined,
        campo: 'Motivo de la anulación',
        accion: 'Anular factura',
        peligro: true,
      });
      if (motivo) this.changeStatus(this.billService.anular(bill.id, motivo));
    } else if (
      await this.dialogo.confirmar({
        titulo: `Activar la factura #${bill.id}`,
        mensaje: bill.idCaja
          ? 'Los productos se descuentan otra vez del inventario.'
          : undefined,
        accion: 'Activar factura',
      })
    ) {
      this.changeStatus(this.billService.activar(bill.id));
    }
  }

  private changeStatus(peticion: Observable<Response<Bill>>): void {
    this.loading = true;

    peticion.subscribe({
      next: (response) => {
        this.loading = false;
        this.avisos.exito(response.message);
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
