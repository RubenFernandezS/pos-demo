import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, map, Observable } from 'rxjs';
import { UserLogin } from '../models/userLogin';
import { Response } from '../models/response';
import { environment } from 'src/environments/environment';
import { Router } from '@angular/router';

const httpOption = {
  headers: new HttpHeaders({
    'Content-Type': 'application/json',
  }),
};

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private url: string = environment.apiUrl + '/Access/Login';
  private userSubject: BehaviorSubject<UserLogin | null>;
  public user$: Observable<UserLogin | null>;

  public get userData(): UserLogin | null {
    return this.userSubject.value;
  }

  public get isAuthenticated(): boolean {
    return this.userData !== null && !this.isTokenExpired();
  }

  constructor(private _http: HttpClient, private router: Router) {
    const storedUser = this.getStoredUser();
    this.userSubject = new BehaviorSubject<UserLogin | null>(storedUser);
    this.user$ = this.userSubject.asObservable();

    // Verificar token al iniciar
    if (storedUser && this.isTokenExpired()) {
      this.logout();
    }
  }

  private getStoredUser(): UserLogin | null {
    const userStr = sessionStorage.getItem('user');
    if (!userStr) return null;

    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  }

  login(username: string, password: string): Observable<Response<UserLogin>> {
    return this._http
      .post<Response<UserLogin>>(this.url, { username, password }, httpOption)
      .pipe(
        map((res) => {
          if (res.success) {
            const user: UserLogin = {
              id: res.data.id,
              userName: res.data.userName,
              name: res.data.name,
              token: res.data.token,
              role: res.data.role,
              status: res.data.status,
            };

            // Guardar usuario y timestamp de login
            sessionStorage.setItem('user', JSON.stringify(user));
            sessionStorage.setItem('loginTime', Date.now().toString());
            sessionStorage.setItem('lastActivity', Date.now().toString());

            this.userSubject.next(user);
          }
          return res;
        })
      );
  }

  logout() {
    sessionStorage.removeItem('user');
    sessionStorage.removeItem('loginTime');
    sessionStorage.removeItem('lastActivity');
    this.userSubject.next(null);
    this.router.navigate(['/login']);
  }

  private isTokenExpired(): boolean {
    const loginTime = sessionStorage.getItem('loginTime');
    if (!loginTime) return true;

    const elapsed = Date.now() - parseInt(loginTime);
    const maxSessionTime = 8 * 60 * 60 * 1000; // 8 horas

    return elapsed > maxSessionTime;
  }

  // Método para refrescar actividad manualmente si es necesario
  updateActivity() {
    sessionStorage.setItem('lastActivity', Date.now().toString());
  }
}
