import { Injectable, signal } from '@angular/core';

export interface Pregunta {
  titulo: string;
  mensaje?: string;
  /** Texto del botón que confirma: la acción, no "Aceptar". */
  accion: string;
  peligro?: boolean;
  /** Si está, se pide un texto obligatorio con esta etiqueta. */
  campo?: string;
  valor?: string; // Texto inicial del campo
  maximo?: number; // Caracteres; 200 si no se indica
  numero?: boolean; // Pide un monto de 0 o más
  opcional?: boolean; // Se puede dejar vacío
}

/** Reemplaza a confirm() y prompt(). Lo muestra DialogoComponent. */
@Injectable({ providedIn: 'root' })
export class DialogoService {
  private responder: ((valor: string | null) => void) | null = null;
  private readonly _pregunta = signal<Pregunta | null>(null);
  readonly pregunta = this._pregunta.asReadonly();

  async confirmar(pregunta: Pregunta): Promise<boolean> {
    return (await this.abrir(pregunta)) !== null;
  }

  /** El texto escrito, o null si se canceló. */
  pedirTexto(pregunta: Pregunta & { campo: string }): Promise<string | null> {
    return this.abrir(pregunta);
  }

  cerrar(valor: string | null): void {
    this._pregunta.set(null);
    this.responder?.(valor);
    this.responder = null;
  }

  private abrir(pregunta: Pregunta): Promise<string | null> {
    this.cerrar(null);
    this._pregunta.set(pregunta);
    return new Promise((resolve) => (this.responder = resolve));
  }
}
