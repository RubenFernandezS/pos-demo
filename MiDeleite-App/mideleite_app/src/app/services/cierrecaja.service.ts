import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CierreCaja } from '../models/cierreCaja';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class CierrecajaService {
  private url: string = environment.apiUrl + '/CierreCaja';

  constructor(private http: HttpClient) {}

  /** Cajas ya cerradas. */
  get(): Observable<CierreCaja[]> {
    return this.http.get<CierreCaja[]>(this.url);
  }

  /** Caja abierta del usuario con sus totales, o null si no tiene. */
  actual(): Observable<CierreCaja | null> {
    return this.http.get<CierreCaja | null>(this.url + '/actual');
  }

  abrir(montoApertura: number): Observable<CierreCaja> {
    return this.http.post<CierreCaja>(this.url + '/abrir', { montoApertura });
  }

  /** version: la del resumen que revisó el usuario. */
  cerrar(version: number): Observable<CierreCaja> {
    return this.http.post<CierreCaja>(this.url + '/cerrar', { version });
  }
}
