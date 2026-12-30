import { Component, OnInit } from '@angular/core';
import { Subscription, forkJoin } from 'rxjs';
import { Bill } from 'src/app/models/bill';
import { paginaVacia } from 'src/app/models/pagina';
import { reporteVacio } from 'src/app/models/reporteVentas';
import { BillService } from 'src/app/services/bill.service';
import { ReportesService } from 'src/app/services/reportes.service';
import { diaCR } from 'src/app/utils/fecha';
import { mensajeError } from 'src/app/utils/http';

@Component({
    selector: 'app-report-daily',
    templateUrl: './report-daily.component.html',
    styleUrls: ['./report-daily.component.css'],
    standalone: false
})
export class ReportDailyComponent implements OnInit {
  bills = paginaVacia<Bill>();
  reporte = reporteVacio();
  loading: boolean = false;
  error: string | null = null;
  selectedDate: string = diaCR();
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

    const dia = this.selectedDate;
    this.carga = forkJoin({
      reporte: this.reportesService.ventas(dia, dia),
      bills: this.billService.get(dia, dia, pagina),
    }).subscribe({
      next: ({ reporte, bills }) => {
        this.reporte = reporte;
        this.bills = bills;
        this.loading = false;
      },
      error: (err) => {
        // No dejar en pantalla los datos de otro día
        this.reporte = reporteVacio();
        this.bills = paginaVacia();
        this.error = mensajeError(err, 'Error al cargar el reporte');
        this.loading = false;
      },
    });
  }

  onDateChange(date: string): void {
    if (!date) return; // Fecha a medio escribir
    this.selectedDate = date;
    this.load();
  }
}
