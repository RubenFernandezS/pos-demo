// cierres.component.ts
import { Component, OnInit } from '@angular/core';
import { CierreCaja } from 'src/app/models/cierreCaja';
import { CierrecajaService } from 'src/app/services/cierrecaja.service';
import { diaCR, enRangoCR } from 'src/app/utils/fecha';

@Component({
  selector: 'app-cierres',
  templateUrl: './cierres.component.html',
  styleUrls: ['./cierres.component.css'],
})
export class CierresComponent implements OnInit {
  cierresCaja: CierreCaja[] = [];
  cierresCajaFiltrados: CierreCaja[] = [];
  loading: boolean = false;
  error: string | null = null;

  // Filtros de fecha
  fechaInicio: string = '';
  fechaFin: string = '';

  constructor(private cierreCajaService: CierrecajaService) {}

  ngOnInit(): void {
    this.inicializarFiltroUltimoMes();
    this.loadCierresCaja();
  }

  // Inicializar filtro para mostrar solo el último mes por defecto
  inicializarFiltroUltimoMes(): void {
    // Desde el primer día del mes anterior hasta hoy
    this.fechaFin = diaCR();
    const [anio, mes] = this.fechaFin.split('-').map(Number);
    this.fechaInicio = diaCR(new Date(anio, mes - 2, 1, 12));
  }

  // Aplicar filtro cuando cambian las fechas
  aplicarFiltro(): void {
    if (!this.fechaInicio || !this.fechaFin) {
      this.cierresCajaFiltrados = [...this.cierresCaja];
      return;
    }

    this.cierresCajaFiltrados = this.cierresCaja.filter((cierre) =>
      enRangoCR(cierre.horaCierre!, this.fechaInicio, this.fechaFin)
    );
  }

  // Limpiar filtros y volver al último mes
  limpiarFiltros(): void {
    this.inicializarFiltroUltimoMes();
    this.aplicarFiltro();
  }

  loadCierresCaja(): void {
    this.loading = true;
    this.error = null;

    this.cierreCajaService.get().subscribe({
      next: (data) => {
        this.cierresCaja = data;
        this.aplicarFiltro(); // Aplicar filtro después de cargar los datos
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Error al cargar los cierres de caja: ' + err.message;
        this.loading = false;
      },
    });
  }
}
