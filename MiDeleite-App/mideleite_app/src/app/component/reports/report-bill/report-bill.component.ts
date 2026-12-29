import { Component, OnInit } from '@angular/core';
import { Bill } from 'src/app/models/bill';
import { Product } from 'src/app/models/product';
import { BillService } from 'src/app/services/bill.service';
import { ClientService } from 'src/app/services/client.service';
import { ProductService } from 'src/app/services/product.service';
import { ConceptService } from 'src/app/services/concept.service';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import * as XLSX from 'xlsx'; // Importar xlsx
import * as FileSaver from 'file-saver';

interface BillWithClientName extends Bill {
  clientName?: string;
}

interface ProductSale {
  name: string;
  quantity: number;
}

@Component({
  selector: 'app-report-bill',
  templateUrl: './report-bill.component.html',
  styleUrls: ['./report-bill.component.css'],
})
export class ReportBillComponent implements OnInit {
  bills: Bill[] = [];
  filteredBills: BillWithClientName[] = [];
  products: Product[] = [];
  error: string | null = null;
  startDate: string = '';
  endDate: string = new Date().toISOString().split('T')[0];
  selectedDate: string = this.getCurrentDate();

  loading: boolean = false;

  // Sales totals
  totalSales: number = 0;
  totalCash: number = 0;
  totalCard: number = 0;
  totalSinpe: number = 0;

  // Product sales
  productSales: ProductSale[] = [];

  constructor(
    private billService: BillService,
    private productService: ProductService,
    private conceptService: ConceptService,
    private clientService: ClientService
  ) {}

  ngOnInit(): void {
    this.initDate();
    this.loadProducts();
    //this.applyDateFilters();
    this.loadBills();
  }

  initDate() {
    let end = new Date(this.endDate);
    end.setDate(end.getDate() - 1);
    end.setHours(23, 59, 59);
    this.endDate = end.toISOString().split('T')[0];

    let start = new Date();
    start.setHours(0, 0, 0);
    start.setMonth(start.getMonth() - 1);
    this.startDate = start.toISOString().split('T')[0];
  }

  exportToExcel(): void {
    // Preparar los datos para exportar
    const dataToExport = this.filteredBills.map((bill) => ({
      ID: bill.id,
      Cliente: bill.clientName,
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

  getCurrentDate(): string {
    let today = new Date();
    //today.setDate(today.getDate() - 1)
    return today.toISOString().split('T')[0];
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

  applyDateFilters(): void {
    if (!this.startDate || !this.endDate) {
      this.filteredBills = [...this.bills];
      return;
    }

    const start = new Date(this.startDate);
    start.setHours(0, 0, 0);
    start.setDate(start.getDate() + 1);
    const end = new Date(this.endDate);
    end.setDate(end.getDate() + 1);
    end.setHours(23, 59, 59); // Establecer al final del día

    console.log('Fecha inicio ' + start);
    console.log('Fecha fin ' + end);

    this.filteredBills = this.bills.filter((bill) => {
      const billDate = new Date(bill.date);

      return billDate >= start && billDate <= end;
    });
    this.filterBillsByDate();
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

  filterBillsByDate(): void {
    // Reiniciar totales
    this.totalSales = 0;
    this.totalCash = 0;
    this.totalCard = 0;
    this.totalSinpe = 0;
    this.productSales = [];

    // Filtrar facturas por fecha
    /*const filteredBills = this.bills.filter((bill) => {
      // Convertir la fecha de la factura a formato ISO y comparar solo la parte de la fecha
      const billDate = new Date(bill.date).toISOString().split('T')[0];
      return billDate >= this.startDate && billDate <= this.startDate;
    });*/
    console.log('inicia ' + this.startDate + ' Final ' + this.endDate);
    // Fetch client names for filtered bills
    const clientRequests = this.filteredBills.map((bill) =>
      this.clientService.getClient(bill.idClient).pipe(
        map((client) => ({ ...bill, clientName: client.name })),
        catchError(() =>
          of({ ...bill, clientName: `Cliente ${bill.idClient}` })
        )
      )
    );

    // Wait for all client name requests to complete
    forkJoin(clientRequests).subscribe({
      next: (billsWithNames) => {
        this.filteredBills = billsWithNames;

        // Calculate sales totals
        this.totalSales = this.filteredBills.reduce(
          (sum, bill) => sum + bill.total,
          0
        );
        this.totalCash = this.filteredBills.reduce(
          (sum, bill) => sum + bill.montoEfectivo,
          0
        );
        this.totalCard = this.filteredBills.reduce(
          (sum, bill) => sum + bill.montoTarjeta,
          0
        );
        this.totalSinpe = this.filteredBills.reduce(
          (sum, bill) => sum + bill.montoSinpe,
          0
        );

        // Calcular ventas de productos
        this.calculateProductSales();
      },
      error: (err) => {
        this.error = 'Error al cargar nombres de clientes: ' + err.message;
      },
    });
  }

  calculateProductSales(): void {
    const productSalesMap = new Map<string, number>();

    // Crear un array de observables para obtener conceptos de cada factura
    const conceptRequests = this.filteredBills.map((bill) =>
      this.conceptService
        .getConceptsBill(bill.id)
        .pipe(catchError(() => of([])))
    );

    // Esperar a que se completen todas las solicitudes de conceptos
    forkJoin(conceptRequests).subscribe({
      next: (conceptsList) => {
        conceptsList.forEach((concepts) => {
          concepts.forEach((concept) => {
            const productName =
              this.products.find((p) => p.id === concept.idProduct)?.name ||
              'Producto Desconocido';
            const currentQuantity = productSalesMap.get(productName) || 0;
            productSalesMap.set(
              productName,
              currentQuantity + concept.quantity
            );
          });
        });

        // Convertir mapa a array ordenado
        this.productSales = Array.from(productSalesMap, ([name, quantity]) => ({
          name,
          quantity,
        })).sort((a, b) => b.quantity - a.quantity);
      },
      error: (err) => {
        this.error = 'Error al cargar conceptos de facturas: ' + err.message;
      },
    });
  }

  onDateChange(date: string): void {
    this.selectedDate = date;
    this.filteredBills = [];

    this.applyDateFilters();
    //this.filterBillsByDate();
  }
}
