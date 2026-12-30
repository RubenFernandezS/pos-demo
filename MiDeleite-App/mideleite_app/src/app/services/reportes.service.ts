import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ReporteVentas } from '../models/reporteVentas';
import { parametros } from '../utils/http';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class ReportesService {
  private url: string = environment.apiUrl + '/Reportes';

  constructor(private http: HttpClient) {}

  /** Días de Costa Rica (YYYY-MM-DD), ambos incluidos. */
  ventas(desde: string, hasta: string): Observable<ReporteVentas> {
    return this.http.get<ReporteVentas>(this.url + '/ventas', {
      params: parametros({ desde, hasta }),
    });
  }
}
