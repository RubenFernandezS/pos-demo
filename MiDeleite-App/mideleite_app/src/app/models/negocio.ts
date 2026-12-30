/** Datos del negocio que salen en los tiquetes. Lo vacío no se imprime. */
export interface Negocio {
  nombre: string;
  propietario: string;
  cedula: string;
  direccion: string;
  telefono: string;
  email: string;
  mensaje: string;
  tieneLogo: boolean;
}
