import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { from, Observable } from 'rxjs';
import { Category } from '../models/category';
import { environment } from 'src/environments/environment';

const httpOption = {
  headers: new HttpHeaders({
    'Contend-Type': 'application/json',
  }),
};

@Injectable({
  providedIn: 'root',
})
export class CategoryService {
  constructor(private http: HttpClient) {}

  //url: string = 'http://localhost:84/api/Category';
  //url: string = 'https://localhost:7203/api/Category';
  //url: string = 'https://ferseg.site/pos-api/api/Category';
  private url: string = environment.apiUrl + '/Category';

  get(): Observable<Category[]> {
    return this.http.get<Category[]>(this.url);
  }

  post(name: string): Observable<Category> {
    return this.http.post<Category>(this.url, { name });
  }

  put(id: number, name: string): Observable<Category> {
    return this.http.put<Category>(`${this.url}/${id}`, { name });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
