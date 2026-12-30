import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CierreCaja } from '../models/cierreCaja';
import { Pagina } from '../models/pagina';
import { parametros } from '../utils/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class CierrecajaService {
  private url: string = environment.apiUrl + '/CierreCaja';

  constructor(private http: HttpClient) {}

  /** Cajas ya cerradas. */
  get(desde: string, hasta: string, pagina: number): Observable<Pagina<CierreCaja>> {
    return this.http.get<Pagina<CierreCaja>>(this.url, {
      params: parametros({ desde, hasta, pagina }),
    });
  }

  /** Cajas abiertas de todos los usuarios (solo administrador). */
  abiertas(): Observable<CierreCaja[]> {
    return this.http.get<CierreCaja[]>(this.url + '/abiertas');
  }

  /** Cierra la caja de otro usuario (solo administrador), contada o no. */
  cerrarOtra(
    id: number,
    version: number,
    efectivoContado: number | null
  ): Observable<CierreCaja> {
    return this.http.post<CierreCaja>(`${this.url}/${id}/cerrar`, {
      version,
      efectivoContado,
    });
  }

  /** Caja abierta del usuario con sus totales, o null si no tiene. */
  actual(): Observable<CierreCaja | null> {
    return this.http.get<CierreCaja | null>(this.url + '/actual');
  }

  abrir(montoApertura: number): Observable<CierreCaja> {
    return this.http.post<CierreCaja>(this.url + '/abrir', { montoApertura });
  }

  /** version: la del resumen que revisó el usuario. */
  cerrar(version: number, efectivoContado: number): Observable<CierreCaja> {
    return this.http.post<CierreCaja>(this.url + '/cerrar', {
      version,
      efectivoContado,
    });
  }
}
