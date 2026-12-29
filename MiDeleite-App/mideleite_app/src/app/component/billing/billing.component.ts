import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { Bill } from '../../models/bill';
import { Client } from '../../models/client';
import { Product } from '../../models/product';
import { Concept } from '../../models/concept';
import { BillService } from '../../services/bill.service';
import { ClientService } from '../../services/client.service';
import { ConceptService } from '../../services/concept.service';
import { ProductService } from '../../services/product.service';
import * as XLSX from 'xlsx'; // Importar xlsx
import * as FileSaver from 'file-saver';
import { UserLogin } from 'src/app/models/userLogin';
import { AuthService } from 'src/app/services/auth.service';
import { Observable } from 'rxjs';

declare var bootstrap: any;

@Component({
  selector: 'app-billing',
  templateUrl: './billing.component.html',
  styleUrls: ['./billing.component.css'],
})
export class BillingComponent implements OnInit {
  bills: Bill[] = [];
  filteredBills: Bill[] = [];
  clients: Client[] = [];
  loading: boolean = false;
  error: string | null = null;
  userrole: string = '';

  // Filtros de fecha
  startDate: string = '';
  endDate: string = '';

  // Factura actual para ver detalles o reimprimir
  currentBill: Bill = this.resetBill();

  // Conceptos de la factura actual
  currentConcepts: Concept[] = [];

  // Productos disponibles
  products: Product[] = [];

  // Referencias a los modales
  viewModal: any;
  @ViewChild('viewBillModal') viewBillModal!: ElementRef;

  constructor(
    private billService: BillService,
    private clientService: ClientService,
    private conceptService: ConceptService,
    private productService: ProductService,
    private authService: AuthService
  ) {
    //this.userrole = authService.userData.role;
    this.userrole = authService.userData?.role || '';
  }

  ngOnInit(): void {
    this.loadClients();
    this.loadProducts();
    this.initDateFilters();
    this.loadBills();
  }

  ngAfterViewInit() {
    // Inicializar el modal de Bootstrap
    this.viewModal = new bootstrap.Modal(this.viewBillModal.nativeElement);
  }

  // Inicializar los filtros de fecha para mostrar el último mes por defecto
  initDateFilters(): void {
    const today = new Date();
    today.setDate(today.getDate() - 1);
    this.endDate = today.toISOString().split('T')[0]; // Fecha actual en formato YYYY-MM-DD

    // Fecha hace un mes
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    oneMonthAgo.setDate(oneMonthAgo.getDate() - 1);
    this.startDate = oneMonthAgo.toISOString().split('T')[0];

    this.applyDateFilters();
  }

  loadBills(): void {
    this.loading = true;
    this.error = null;

    this.billService.get().subscribe({
      next: (data) => {
        this.bills = data;
        this.applyDateFilters(); // Filtrar las facturas por fecha
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Error al cargar las facturas: ' + err.message;
        this.loading = false;
      },
    });
  }

  loadClients(): void {
    this.clientService.get().subscribe({
      next: (data) => {
        this.clients = data;
      },
      error: (err) => {
        this.error = 'Error al cargar los clientes: ' + err.message;
      },
    });
  }

  loadProducts(): void {
    this.productService.get().subscribe({
      next: (data) => {
        this.products = data;
      },
      error: (err) => {
        this.error = 'Error al cargar los productos: ' + err.message;
      },
    });
  }

  getClientName(idClient: number): string {
    const client = this.clients.find((c) => c.id === idClient);
    return client ? client.name : 'Cliente no encontrado';
  }

  getProductName(idProduct: number): string {
    const product = this.products.find((p) => p.id === idProduct);
    return product ? product.name : 'Producto no encontrado';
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

  // Método para aplicar los filtros de fecha
  applyDateFilters(): void {
    if (!this.startDate || !this.endDate) {
      this.filteredBills = [...this.bills];
      return;
    }

    const start = new Date(this.startDate);
    const end = new Date(this.endDate);
    end.setDate(end.getDate() + 1);
    end.setHours(23, 59, 59); // Establecer al final del día

    /* console.log('Fecha inicio ' + start);
    console.log('Fecha fin ' + end);*/

    this.filteredBills = this.bills.filter((bill) => {
      const billDate = new Date(bill.date);

      return billDate >= start && billDate <= end;
    });
  }

  // Método para abrir el modal de vista detallada
  openViewModal(bill: Bill): void {
    this.currentBill = { ...bill }; // Clonar para evitar referencias directas
    this.loading = true; // Mostrar indicador de carga

    // Primero cargar los conceptos y luego abrir el modal
    this.conceptService.getConceptsBill(bill.id).subscribe({
      next: (data) => {
        // Asegurarse de que cada concepto tenga un subtotal calculado
        this.currentConcepts = data.map((concept) => {
          // Si no existe la propiedad subtotal o es cero, calcularla
          if (!concept.subtotal) {
            concept.subtotal = concept.quantity * concept.price;
          }
          return concept;
        });

        this.loading = false;
        // Abrir el modal una vez que los datos se hayan cargado
        setTimeout(() => {
          this.viewModal.show();
        }, 100);
      },
      error: (err) => {
        this.error =
          'Error al cargar los conceptos de la factura: ' + err.message;
        this.loading = false;
        // Abrir el modal aunque haya error, para mostrar al menos los datos básicos
        this.viewModal.show();
      },
    });
  }

  // Método para reimprimir una factura
  reprintBill(bill: Bill): void {
    // Si aún no se han cargado los conceptos, cargarlos primero
    if (this.currentConcepts.length === 0 || this.currentBill.id !== bill.id) {
      this.conceptService.getConceptsBill(bill.id).subscribe({
        next: (concepts) => {
          // Asegurarse de que cada concepto tenga un subtotal calculado
          this.currentConcepts = concepts.map((concept) => {
            // Si no existe la propiedad subtotal o es cero, calcularla
            if (!concept.subtotal) {
              concept.subtotal = concept.quantity * concept.price;
            }
            return concept;
          });
          this.printTicket(bill);
        },
        error: (err) => {
          this.error =
            'Error al cargar los conceptos de la factura: ' + err.message;
          // Imprimir sin conceptos si falla la carga
          this.printTicket(bill);
        },
      });
    } else {
      this.printTicket(bill);
    }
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
        const productName = this.getProductName(concept.idProduct);
        const subtotal = concept.subtotal || concept.quantity * concept.price;
        ticketHTML += `
          <tr>
            <td>${concept.quantity}</td>
            <td>${productName}</td>
            <td>₡${concept.price.toFixed(2)}</td>
            <td>₡${subtotal.toFixed(2)}</td>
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
    const clientName = this.getClientName(bill.idClient);
    if (clientName !== 'Cliente no encontrado') {
      ticketHTML += `<div>Nombre: ${clientName}</div>`;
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

  // Método para confirmar el cambio de estado de una factura
  confirmChangeStatus(bill: Bill): void {
    const action = bill.status === 1 ? 'anular' : 'activar';
    if (confirm(`¿Está seguro que desea ${action} la factura #${bill.id}?`)) {
      this.changeStatus(bill);
    }
  }

  // Método para cambiar el estado de una factura
  changeStatus(bill: Bill): void {
    this.loading = true;

    this.billService.changeStatus(bill).subscribe({
      next: (response) => {
        this.loading = false;
        alert(
          response.message ||
            `La factura ha sido ${
              bill.status === 1 ? 'anulada' : 'activada'
            } correctamente`
        );
        this.loadBills(); // Recargar la lista de facturas
      },
      error: (err) => {
        this.loading = false;
        this.error = `Error al ${
          bill.status === 1 ? 'anular' : 'activar'
        } la factura: ${err.message}`;
      },
    });
  }

  exportToExcel(): void {
    // Preparar los datos para exportar
    const dataToExport = this.filteredBills.map((bill) => ({
      ID: bill.id,
      Cliente: this.getClientName(bill.idClient),
      Fecha: new Date(bill.date).toLocaleDateString('es-CR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }),
      Total: bill.total,
      Efectivo: bill.montoEfectivo,
      Tarjeta: bill.montoTarjeta,
      SINPE: bill.montoSinpe,
      Estado: bill.status === 1 ? 'Activa' : 'Anulada',
    }));

    // Crear una hoja de trabajo
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(dataToExport);

    // Crear un libro de trabajo
    const workbook: XLSX.WorkBook = {
      Sheets: { Facturas: worksheet },
      SheetNames: ['Facturas'],
    };

    // Generar el archivo Excel
    const excelBuffer: any = XLSX.write(workbook, {
      bookType: 'xlsx',
      type: 'array',
    });

    // Guardar el archivo
    const fileName = `Facturas_${this.startDate}_al_${this.endDate}.xlsx`;
    const fileType =
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    const blob = new Blob([excelBuffer], { type: fileType });
    FileSaver.saveAs(blob, fileName);
  }
}
