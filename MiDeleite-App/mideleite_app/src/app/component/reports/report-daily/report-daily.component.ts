import { Component, OnInit } from '@angular/core';
import { Bill } from 'src/app/models/bill';
import { Product } from 'src/app/models/product';
import { BillService } from 'src/app/services/bill.service';
import { ClientService } from 'src/app/services/client.service';
import { ProductService } from 'src/app/services/product.service';
import { ConceptService } from 'src/app/services/concept.service';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { diaCR } from 'src/app/utils/fecha';

interface BillWithClientName extends Bill {
  clientName?: string;
}

interface ProductSale {
  name: string;
  quantity: number;
}

@Component({
  selector: 'app-report-daily',
  templateUrl: './report-daily.component.html',
  styleUrls: ['./report-daily.component.css'],
})
export class ReportDailyComponent implements OnInit {
  bills: Bill[] = [];
  filteredBills: BillWithClientName[] = [];
  products: Product[] = [];
  loading: boolean = false;
  error: string | null = null;
  selectedDate: string = diaCR();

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
    this.loadProducts();
    this.loadBills();
  }

  loadBills(): void {
    this.loading = true;
    this.error = null;

    this.billService.get().subscribe({
      next: (data) => {
        this.bills = data;
        this.filterBillsByDate();
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Error al cargar las facturas: ' + err.message;
        this.loading = false;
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

  filterBillsByDate(): void {
    // Reiniciar totales
    this.totalSales = 0;
    this.totalCash = 0;
    this.totalCard = 0;
    this.totalSinpe = 0;
    this.productSales = [];

    // Filtrar facturas por fecha
    const filteredBills = this.bills.filter((bill) => {
      return diaCR(bill.date) === this.selectedDate;
    });

    // Fetch client names for filtered bills
    const clientRequests = filteredBills.map((bill) =>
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

        // Las anuladas se listan, pero no suman
        const activas = this.filteredBills.filter((b) => b.status === 1);
        this.totalSales = activas.reduce(
          (sum, bill) => sum + bill.total,
          0
        );
        this.totalCash = activas.reduce(
          (sum, bill) => sum + bill.montoEfectivo,
          0
        );
        this.totalCard = activas.reduce(
          (sum, bill) => sum + bill.montoTarjeta,
          0
        );
        this.totalSinpe = activas.reduce(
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
    const conceptRequests = this.filteredBills.filter((b) => b.status === 1).map((bill) =>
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

    this.filterBillsByDate();
  }
}
