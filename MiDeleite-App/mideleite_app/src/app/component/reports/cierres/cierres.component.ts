// cierres.component.ts
import { Component, OnInit } from '@angular/core';
import { CierreCaja } from 'src/app/models/cierreCaja';
import { CierrecajaService } from 'src/app/services/cierrecaja.service';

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
    const hoy = new Date();
    hoy.setDate(hoy.getDate() - 1);

    // Obtener el primer día del mes anterior
    const primerDiaMesAnterior = new Date(
      hoy.getFullYear(),
      hoy.getMonth() - 1,
      1
    );

    // Formato para el input date (YYYY-MM-DD)
    this.fechaInicio = primerDiaMesAnterior.toISOString().split('T')[0];
    this.fechaFin = hoy.toISOString().split('T')[0];
  }

  // Aplicar filtro cuando cambian las fechas
  aplicarFiltro(): void {
    if (!this.fechaInicio || !this.fechaFin) {
      this.cierresCajaFiltrados = [...this.cierresCaja];
      return;
    }

    // Crear objetos Date con la zona horaria local
    const fechaInicioObj = new Date(this.fechaInicio + 'T00:00:00');
    const fechaFinObj = new Date(this.fechaFin + 'T23:59:59');

    this.cierresCajaFiltrados = this.cierresCaja.filter((cierre) => {
      // Asegurarse de que horaCierre es un objeto Date
      const fechaCierre =
        typeof cierre.horaCierre === 'string'
          ? new Date(cierre.horaCierre)
          : cierre.horaCierre;
      return fechaCierre >= fechaInicioObj && fechaCierre <= fechaFinObj;
    });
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
