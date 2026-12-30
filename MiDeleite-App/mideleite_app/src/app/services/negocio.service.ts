import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Negocio } from '../models/negocio';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class NegocioService {
  private url: string = environment.apiUrl + '/Negocio';

  constructor(private http: HttpClient) {}

  get(): Observable<Negocio> {
    return this.http.get<Negocio>(this.url);
  }

  put(negocio: Negocio): Observable<Negocio> {
    return this.http.put<Negocio>(this.url, negocio);
  }
}
