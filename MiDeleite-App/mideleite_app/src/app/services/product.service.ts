import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Product } from '../models/product';
import { Pagina } from '../models/pagina';
import { Response } from '../models/response';
import { parametros } from '../utils/http';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class ProductService {
  private url: string = environment.apiUrl + '/Products';

  constructor(private http: HttpClient) {}

  /** Todos, para el punto de venta. */
  get(): Observable<Product[]> {
    return this.http.get<Product[]>(this.url);
  }

  listado(buscar: string, pagina: number): Observable<Pagina<Product>> {
    return this.http.get<Pagina<Product>>(this.url + '/listado', {
      params: parametros({ buscar, pagina }),
    });
  }

  post(product: Product): Observable<Response<Product>> {
    return this.http.post<Response<Product>>(this.url, product);
  }

  /** stockAnterior: el que mostraba el formulario al abrirse. */
  put(product: Product, stockAnterior: number): Observable<Response<Product>> {
    return this.http.put<Response<Product>>(`${this.url}/${product.id}`, {
      ...product,
      stockAnterior,
    });
  }

  changeStatus(product: Product): Observable<Response<Product>> {
    return this.http.put<Response<Product>>(this.url + '/anular', product);
  }
}
