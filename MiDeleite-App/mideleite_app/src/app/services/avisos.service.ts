import { Injectable, signal } from '@angular/core';

export interface Aviso {
  id: number;
  tipo: 'exito' | 'error' | 'info';
  texto: string;
}

/** Avisos breves que no interrumpen. Los de error quedan hasta cerrarlos. */
@Injectable({ providedIn: 'root' })
export class AvisosService {
  private siguiente = 1;
  private readonly _avisos = signal<Aviso[]>([]);
  readonly avisos = this._avisos.asReadonly();

  exito(texto: string): void {
    // Si algo ya salió bien, los errores anteriores sobran
    this._avisos.update((lista) => lista.filter((a) => a.tipo !== 'error'));
    this.agregar('exito', texto, 5000);
  }

  error(texto: string): void {
    this.agregar('error', texto);
  }

  info(texto: string): void {
    this.agregar('info', texto);
  }

  cerrar(id: number): void {
    this._avisos.update((lista) => lista.filter((a) => a.id !== id));
  }

  /** Al entrar: lo avisado antes ya no aplica. */
  limpiar(): void {
    this._avisos.set([]);
  }

  private agregar(tipo: Aviso['tipo'], texto: string, duracion?: number): void {
    const id = this.siguiente++;
    // El mismo mensaje no se acumula: queda solo el último
    this._avisos.update((lista) => [
      ...lista.filter((a) => a.texto !== texto),
      { id, tipo, texto },
    ]);
    if (duracion) setTimeout(() => this.cerrar(id), duracion);
  }
}
