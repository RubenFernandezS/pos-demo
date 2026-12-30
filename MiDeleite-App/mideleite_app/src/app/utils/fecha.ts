const formato = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Costa_Rica',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Día (YYYY-MM-DD) en Costa Rica, sin importar la zona horaria del navegador. */
export function diaCR(fecha: Date | string = new Date()): string {
  return formato.format(new Date(fecha));
}

/** El mismo día del mes anterior, para los filtros de fecha. */
export function haceUnMesCR(): string {
  const [anio, mes, dia] = diaCR().split('-').map(Number);
  const ultimoDia = new Date(anio, mes - 1, 0).getDate();
  return diaCR(
    new Date(Date.UTC(anio, mes - 2, Math.min(dia, ultimoDia), 18)) // mediodía en Costa Rica
  );
}
