import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { from, Observable } from 'rxjs';
import { Bill } from '../models/bill';
import { Response } from '../models/response';
import { environment } from 'src/environments/environment';

const httpOption = {
  headers: new HttpHeaders({
    'Content-Type': 'application/json',
  }),
};
@Injectable({
  providedIn: 'root',
})
export class BillService {
  //url: string = 'http://localhost:84/api/Bills';
  // url: string = 'https://localhost:7203/api/Bills';
  //url: string = 'https://ferseg.site/pos-api/api/Bills';
  private url: string = environment.apiUrl + '/Bills';

  constructor(private http: HttpClient) {}

  /**
   * Obtiene todas las facturas
   */
  get(): Observable<Bill[]> {
    return this.http.get<Bill[]>(this.url);
  }

  /**
   * Obtiene una factura específica por ID
   * @param id ID de la factura
   */
  getById(id: number): Observable<Bill> {
    return this.http.get<Bill>(`${this.url}/${id}`);
  }

  /**
   * Obtiene las facturas de un cliente específico
   * @param idClient ID del cliente
   */
  getByClient(idClient: number): Observable<Bill[]> {
    return this.http.get<Bill[]>(`${this.url}/client/${idClient}`);
  }

  /**
   * Crea una nueva factura
   * @param bill Datos de la factura a crear
   */
  post(bill: Bill): Observable<Bill> {
    return this.http.post<Bill>(this.url, bill);
  }

  /**
   * Actualiza una factura existente
   * @param bill Datos de la factura a actualizar
   */
  put(bill: Bill): Observable<Bill> {
    return this.http.put<Bill>(`${this.url}/${bill.id}`, bill);
  }

  /**
   * Elimina una factura
   * @param id ID de la factura a eliminar
   */
  delete(id: number): Observable<any> {
    return this.http.delete(`${this.url}/${id}`);
  }

  /**
   * Cambia el estado de una factura
   */
  changeStatus(bill: Bill): Observable<Response<Bill>> {
    return this.http.put<Response<Bill>>(
      this.url + '/anular',
      bill,
      httpOption
    );
  }

  getDate(): Observable<string> {
    return this.http.get<string>(this.url + '/date');
  }
  /*
  get(): Observable<Bill[]> {
    return this.http.get<Bill[]>(this.url);
  }

  getDate(): Observable<string> {
    return this.http.get<string>(this.url + '/date');
  }

  post(bill: Bill): Observable<number> {
    return this.http.post<number>(this.url, bill, httpOption);
  }

  put(bill: Bill): Observable<Bill> {
    return this.http.put<Bill>(this.url, bill, httpOption);
  }

  delete(id: number): Observable<Bill> {
    return this.http.delete<Bill>(this.url + '/' + id);
  }*/
}
