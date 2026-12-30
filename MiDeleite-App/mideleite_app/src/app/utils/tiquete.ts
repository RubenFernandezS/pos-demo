import { Negocio } from '../models/negocio';
import { escaparHtml } from './html';

/** Encabezado de los tiquetes. El de cierre no lleva los datos de contacto. */
export function encabezadoTiquete(negocio: Negocio, contacto = true): string {
  const lineas = [
    ['', negocio.propietario],
    ['Ced: ', negocio.cedula],
    ...(contacto
      ? [
          ['', negocio.direccion],
          ['Teléfono: ', negocio.telefono],
          ['Email: ', negocio.email],
        ]
      : []),
  ];

  return `
    <div class="ticket-header" style="overflow-wrap: anywhere;">
      <div class="company-name">${escaparHtml(negocio.nombre)}</div>
      ${lineas
        .filter(([, valor]) => valor)
        .map(([titulo, valor]) => `<div>${titulo}${escaparHtml(valor)}</div>`)
        .join('')}
    </div>
  `;
}

/** Mensaje al pie de los tiquetes de venta. */
export function pieTiquete(negocio: Negocio): string {
  return negocio.mensaje
    ? `<div class="footer"><p>${escaparHtml(negocio.mensaje)}</p></div>`
    : '';
}
