import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';

export interface Demo {
  activo: boolean;
  horasReinicio: number;
  admin: string;
  cajero: string;
  clave: string;
}

/** Datos de la demostración, o null si la API no está en ese modo. */
@Injectable({ providedIn: 'root' })
export class DemoService {
  private readonly _datos = signal<Demo | null>(null);
  readonly datos = this._datos.asReadonly();

  constructor(http: HttpClient) {
    http.get<Demo>(environment.apiUrl + '/Demo').subscribe({
      next: (demo) => this._datos.set(demo.activo ? demo : null),
      error: () => {}, // Sin respuesta queda la entrada normal, que avisa al usarla
    });
  }
}
