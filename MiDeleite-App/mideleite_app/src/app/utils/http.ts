import { HttpErrorResponse, HttpParams } from '@angular/common/http';

/** Mensaje para mostrar: el que envía la API o, si no hay, el del contexto. */
export function mensajeError(err: HttpErrorResponse, contexto: string): string {
  if (err.status === 0) return `${contexto}: no se pudo conectar con el servidor`;
  if (err.status === 403) {
    return `${contexto}: ${err.error?.message || 'no tiene permiso'}`;
  }
  return err.error?.message || contexto;
}

/** Parámetros de consulta, sin los que están vacíos. */
export function parametros(
  valores: Record<string, string | number | undefined>
): HttpParams {
  let params = new HttpParams();
  for (const [nombre, valor] of Object.entries(valores)) {
    if (valor !== undefined && valor !== '') params = params.set(nombre, valor);
  }
  return params;
}
