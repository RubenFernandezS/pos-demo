import { Injectable, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from 'src/environments/environment';

/** Logo del menú y de la entrada: el que subió el administrador o, si no hay, el de la App. */
@Injectable({ providedIn: 'root' })
export class LogoService {
  private readonly url = environment.apiUrl + '/Negocio/logo';
  private readonly version = signal(0); // Cambia la dirección para que se vuelva a pedir
  private readonly _porDefecto = signal(false);
  readonly porDefecto = this._porDefecto.asReadonly();
  readonly src = computed(() =>
    this._porDefecto()
      ? 'assets/img/pos-heladería.png'
      : this.url + (this.version() ? `?v=${this.version()}` : '')
  );

  constructor(private http: HttpClient) {}

  noDisponible(): void {
    this._porDefecto.set(true);
  }

  subir(imagen: Blob): Observable<void> {
    const datos = new FormData();
    datos.append('archivo', imagen, 'logo.png');
    return this.http.put<void>(this.url, datos).pipe(
      tap(() => {
        this.version.set(Date.now());
        this._porDefecto.set(false);
      })
    );
  }

  quitar(): Observable<void> {
    return this.http.delete<void>(this.url).pipe(tap(() => this._porDefecto.set(true)));
  }
}
