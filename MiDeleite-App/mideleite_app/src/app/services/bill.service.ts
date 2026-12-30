import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Bill } from '../models/bill';
import { Pagina } from '../models/pagina';
import { Venta } from '../models/venta';
import { Response } from '../models/response';
import { parametros } from '../utils/http';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class BillService {
  private url: string = environment.apiUrl + '/Bills';

  constructor(private http: HttpClient) {}

  /** Más recientes primero. Días de Costa Rica (YYYY-MM-DD), ambos incluidos. */
  get(desde: string, hasta: string, pagina: number): Observable<Pagina<Bill>> {
    return this.http.get<Pagina<Bill>>(this.url, {
      params: parametros({ desde, hasta, pagina }),
    });
  }

  /** El período completo, sin páginas. */
  exportar(desde: string, hasta: string): Observable<Bill[]> {
    return this.http.get<Bill[]>(this.url + '/exportar', {
      params: parametros({ desde, hasta }),
    });
  }

  getById(id: number): Observable<Bill> {
    return this.http.get<Bill>(`${this.url}/${id}`);
  }

  /** Guarda la factura con sus líneas y descuenta el inventario. */
  post(venta: Venta): Observable<Bill> {
    return this.http.post<Bill>(this.url, venta);
  }

  anular(id: number, motivo: string): Observable<Response<Bill>> {
    return this.http.put<Response<Bill>>(`${this.url}/${id}/anular`, { motivo });
  }

  activar(id: number): Observable<Response<Bill>> {
    return this.http.put<Response<Bill>>(`${this.url}/${id}/activar`, null);
  }
}
