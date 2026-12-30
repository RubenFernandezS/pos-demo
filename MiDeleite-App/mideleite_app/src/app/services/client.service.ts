import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Client } from '../models/client';
import { Pagina } from '../models/pagina';
import { Response } from '../models/response';
import { parametros } from '../utils/http';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class ClientService {
  private url: string = environment.apiUrl + '/Client';

  constructor(private http: HttpClient) {}

  /** Todos, para el punto de venta. */
  get(): Observable<Client[]> {
    return this.http.get<Client[]>(this.url);
  }

  listado(buscar: string, pagina: number): Observable<Pagina<Client>> {
    return this.http.get<Pagina<Client>>(this.url + '/listado', {
      params: parametros({ buscar, pagina }),
    });
  }

  post(client: Client): Observable<Client> {
    return this.http.post<Client>(this.url, client);
  }

  put(client: Client): Observable<Client> {
    return this.http.put<Client>(`${this.url}/${client.id}`, client);
  }

  changeStatus(client: Client): Observable<Response<Client>> {
    return this.http.put<Response<Client>>(this.url + '/anular', client);
  }
}
