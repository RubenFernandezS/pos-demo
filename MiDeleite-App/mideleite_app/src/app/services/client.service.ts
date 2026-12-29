import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { from, Observable } from 'rxjs';
import { Client } from '../models/client';
import { Response } from '../models/response';
import { environment } from 'src/environments/environment';

const httpOption = {
  headers: new HttpHeaders({
    'Contend-Type': 'application/json',
  }),
};

@Injectable({
  providedIn: 'root',
})
export class ClientService {
  //url: string = 'http://localhost:84/api/Client';
  //url: string = 'https://localhost:7203/api/Client';
  //url: string = 'https://ferseg.site/pos-api/api/Client';
  private url: string = environment.apiUrl + '/Client';

  constructor(private http: HttpClient) {}

  get(): Observable<Client[]> {
    return this.http.get<Client[]>(this.url);
  }

  getClient(id: number): Observable<Client> {
    return this.http.get<Client>(`${this.url}/${id}`);
  }

  post(client: Client): Observable<Client> {
    return this.http.post<Client>(this.url, client, httpOption);
  }

  put(client: Client): Observable<Client> {
    return this.http.put<Client>(this.url + '/{client.id}', client, httpOption);
  }

  delete(id: number): Observable<Client> {
    return this.http.delete<Client>(this.url + '/' + id);
  }

  changeStatus(client: Client): Observable<Response<Client>> {
    return this.http.put<Response<Client>>(
      this.url + '/anular',
      client,
      httpOption
    );
  }
}
