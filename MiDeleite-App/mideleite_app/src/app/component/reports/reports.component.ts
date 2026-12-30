import { Component } from '@angular/core';

@Component({
    selector: 'app-reports',
    templateUrl: './reports.component.html',
    standalone: false
})
export class ReportsComponent {
  readonly reportes = [
    { ruta: 'reporte-diario', nombre: 'Diario' },
    { ruta: 'reporte-ventas', nombre: 'Por período' },
    { ruta: 'cierres', nombre: 'Cierres de caja' },
  ];
}
