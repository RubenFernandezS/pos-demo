import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Bill } from '../models/bill';
import { Venta } from '../models/venta';
import { Response } from '../models/response';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class BillService {
  private url: string = environment.apiUrl + '/Bills';

  constructor(private http: HttpClient) {}

  get(): Observable<Bill[]> {
    return this.http.get<Bill[]>(this.url);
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
