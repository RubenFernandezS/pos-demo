import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { UserLogin } from '../models/userLogin';
import { Observable } from 'rxjs';
import { Response } from '../models/response';
import { User } from '../models/user';
import { environment } from 'src/environments/environment';

const httpOption = {
  headers: new HttpHeaders({
    'Contend-Type': 'application/json',
  }),
};

@Injectable({
  providedIn: 'root',
})
export class UserService {
  //url: string = 'http://localhost:84/api/Products';
  //url: string = 'https://localhost:7203/api/Users';
  //url: string = 'https://ferseg.site/pos-api/api/Users';
  private url: string = environment.apiUrl + '/Users';

  constructor(private http: HttpClient) {}

  get(): Observable<User[]> {
    return this.http.get<User[]>(this.url);
  }

  post(user: User): Observable<Response<User>> {
    return this.http.post<Response<User>>(this.url, user, httpOption);
  }

  put(user: User): Observable<Response<User>> {
    return this.http.put<Response<User>>(
      this.url + '/' + encodeURIComponent(user.id),
      user,
      httpOption
    );
  }

  delete(id: number): Observable<User> {
    return this.http.delete<User>(this.url + '/' + id);
  }

  changeStatus(user: User): Observable<Response<User>> {
    return this.http.put<Response<User>>(
      this.url + '/anular',
      user,
      httpOption
    );
  }
}
