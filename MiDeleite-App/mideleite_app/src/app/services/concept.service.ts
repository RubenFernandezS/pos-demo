import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { from, Observable } from 'rxjs';
import { Concept } from '../models/concept';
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
export class ConceptService {
  //url: string = 'http://localhost:84/api/Concepts';
  //url: string = 'https://localhost:7203/api/Concepts';
  //url: string = 'https://ferseg.site/pos-api/api/Concepts';
  private url: string = environment.apiUrl + '/Concepts';

  constructor(private http: HttpClient) {}

  get(): Observable<Concept[]> {
    return this.http.get<Concept[]>(this.url);
  }

  getConceptsBill(id: number): Observable<Concept[]> {
    return this.http.get<Concept[]>(this.url + '/conceptBill/' + id);
  }

  post(concept: Concept): Observable<Concept> {
    return this.http.post<Concept>(this.url, concept, httpOption);
  }

  put(concept: Concept): Observable<Concept> {
    return this.http.put<Concept>(this.url, concept, httpOption);
  }

  delete(id: number): Observable<Concept> {
    return this.http.delete<Concept>(this.url + '/' + id);
  }
}
