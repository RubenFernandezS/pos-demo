import { Component, OnInit } from '@angular/core';
import { Subscription, forkJoin } from 'rxjs';
import { Bill } from 'src/app/models/bill';
import { paginaVacia } from 'src/app/models/pagina';
import { reporteVacio } from 'src/app/models/reporteVentas';
import { BillService } from 'src/app/services/bill.service';
import { ReportesService } from 'src/app/services/reportes.service';
import { exportarFacturas } from 'src/app/utils/excel';
import { diaCR, haceUnMesCR } from 'src/app/utils/fecha';
import { mensajeError } from 'src/app/utils/http';

@Component({
    selector: 'app-report-bill',
    templateUrl: './report-bill.component.html',
    styleUrls: ['./report-bill.component.css'],
    standalone: false
})
export class ReportBillComponent implements OnInit {
  bills = paginaVacia<Bill>();
  reporte = reporteVacio();
  error: string | null = null;
  startDate: string = haceUnMesCR();
  endDate: string = diaCR();
  loading: boolean = false;
  private carga?: Subscription;

  constructor(
    private billService: BillService,
    private reportesService: ReportesService
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(pagina: number = 1): void {
    this.carga?.unsubscribe(); // Descarta la consulta anterior si aún no responde
    this.loading = true;
    this.error = null;

    this.carga = forkJoin({
      reporte: this.reportesService.ventas(this.startDate, this.endDate),
      bills: this.billService.get(this.startDate, this.endDate, pagina),
    }).subscribe({
      next: ({ reporte, bills }) => {
        this.reporte = reporte;
        this.bills = bills;
        this.loading = false;
      },
      error: (err) => {
        // No dejar en pantalla los datos de otro período
        this.reporte = reporteVacio();
        this.bills = paginaVacia();
        this.error = mensajeError(err, 'Error al cargar el reporte');
        this.loading = false;
      },
    });
  }

  exportToExcel(): void {
    const { startDate, endDate } = this;
    this.billService.exportar(startDate, endDate).subscribe({
      next: (bills) => exportarFacturas(bills, startDate, endDate),
      error: (err) => {
        this.error = mensajeError(err, 'Error al exportar las facturas');
      },
    });
  }
}
