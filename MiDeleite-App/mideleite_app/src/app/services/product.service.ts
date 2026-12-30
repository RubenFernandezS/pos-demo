import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Product } from '../models/product';
import { Pagina } from '../models/pagina';
import { Response } from '../models/response';
import { parametros } from '../utils/http';
import { AuthService } from './auth.service';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class ProductService {
  private url: string = environment.apiUrl + '/Products';

  private readonly _existenciasBajas = signal(0);
  /** Productos en su mínimo o por debajo; solo se consulta para el administrador. */
  readonly existenciasBajas = this._existenciasBajas.asReadonly();

  constructor(private http: HttpClient, private authService: AuthService) {}

  actualizarBajas(): void {
    if (this.authService.userData?.role !== 'admin') return;
    this.listado('', 1, true).subscribe({
      next: (pagina) => this._existenciasBajas.set(pagina.total),
      error: () => {}, // Es solo un recordatorio: queda el último número
    });
  }

  /** Todos, para el punto de venta. */
  get(): Observable<Product[]> {
    return this.http.get<Product[]>(this.url);
  }

  listado(
    buscar: string,
    pagina: number,
    bajas: boolean = false
  ): Observable<Pagina<Product>> {
    return this.http.get<Pagina<Product>>(this.url + '/listado', {
      params: parametros({
        buscar,
        pagina,
        bajas: bajas ? 'true' : undefined,
      }),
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
