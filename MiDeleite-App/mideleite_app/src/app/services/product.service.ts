import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { from, Observable } from 'rxjs';
import { Product } from '../models/product';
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
export class ProductService {
  constructor(private http: HttpClient) {}

  //url: string = 'http://localhost:84/api/Products';
  //url: string = 'https://localhost:7203/api/Products';
  private url: string = environment.apiUrl + '/Products';

  get(): Observable<Product[]> {
    return this.http.get<Product[]>(this.url);
  }

  post(product: Product): Observable<Response<Product>> {
    return this.http.post<Response<Product>>(this.url, product, httpOption);
  }

  put(product: Product): Observable<Response<Product>> {
    return this.http.put<Response<Product>>(
      this.url + '/{product.id}',
      product,
      httpOption
    );
  }

  delete(id: number): Observable<Product> {
    return this.http.delete<Product>(this.url + '/' + id);
  }

  changeStatus(product: Product): Observable<Response<Product>> {
    return this.http.put<Response<Product>>(
      this.url + '/anular',
      product,
      httpOption
    );
  }
}
