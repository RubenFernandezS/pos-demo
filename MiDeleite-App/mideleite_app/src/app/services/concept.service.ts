import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Concept } from '../models/concept';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class ConceptService {
  private url: string = environment.apiUrl + '/Concepts';

  constructor(private http: HttpClient) {}

  getConceptsBill(id: number): Observable<Concept[]> {
    return this.http.get<Concept[]>(this.url + '/conceptBill/' + id);
  }
}
