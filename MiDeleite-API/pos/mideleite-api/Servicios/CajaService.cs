using Microsoft.EntityFrameworkCore;
using MiDeleite.AccessData.Data;
using MiDeleite.Models;
using MiDeleite.Models.DTOs;

namespace mideleite_api.Servicios
{
    public class CajaService(ApplicationDbContext db)
    {
        /// <summary>Caja abierta del usuario con sus totales hasta el momento, o null.</summary>
        public async Task<CierresCaja?> Actual(string idUser)
        {
            var caja = await db.CierresCaja.AsNoTracking().FirstOrDefaultAsync(c => c.AbiertaPor == idUser);
            if (caja != null) await Totalizar(caja);
            return caja;
        }

        public async Task<List<CierresCaja>> Abiertas()
        {
            var cajas = await db.CierresCaja.AsNoTracking().Where(c => c.AbiertaPor != null)
                .OrderBy(c => c.HoraApertura).ToListAsync();
            foreach (var caja in cajas) await Totalizar(caja);
            return cajas;
        }

        public async Task<CierresCaja> Abrir(decimal montoApertura, string idUser)
        {
            if (montoApertura < 0)
                throw ReglaNegocioException.Invalida("El monto de apertura no puede ser negativo.");
            if (await db.CierresCaja.AnyAsync(c => c.AbiertaPor == idUser))
                throw YaAbierta();

            var caja = new CierresCaja
            {
                IdUser = idUser,
                AbiertaPor = idUser,
                HoraApertura = DateTimeOffset.UtcNow,
                MontoApertura = decimal.Round(montoApertura, 2)
            };
            db.CierresCaja.Add(caja);
            try
            {
                await db.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                // El índice único rechazó una apertura simultánea
                db.ChangeTracker.Clear();
                if (await db.CierresCaja.AnyAsync(c => c.AbiertaPor == idUser)) throw YaAbierta();
                throw;
            }
            return caja;
        }

        /// <summary>Quien cierra su propia caja debe indicar el efectivo que contó.</summary>
        public async Task<CierresCaja> Cerrar(CerrarCajaDTO dto, string idUser)
        {
            if (dto.EfectivoContado == null)
                throw ReglaNegocioException.Invalida("Indique el efectivo contado.");
            var caja = await db.CierresCaja.FirstOrDefaultAsync(c => c.AbiertaPor == idUser)
                ?? throw ReglaNegocioException.Conflicto("No tiene una caja abierta.");
            return await Cerrar(caja, dto, idUser);
        }

        public async Task<CierresCaja> CerrarOtra(int id, CerrarCajaDTO dto, string idAdmin)
        {
            var caja = await db.CierresCaja.FirstOrDefaultAsync(c => c.Id == id)
                ?? throw ReglaNegocioException.NoExiste("La caja no existe.");
            if (caja.HoraCierre != null)
                throw ReglaNegocioException.Conflicto("La caja ya está cerrada.");
            return await Cerrar(caja, dto, idAdmin);
        }

        private async Task<CierresCaja> Cerrar(CierresCaja caja, CerrarCajaDTO dto, string idUserCierre)
        {
            if (caja.Version != dto.Version) throw Cambio();

            await Totalizar(caja);
            caja.HoraCierre = DateTimeOffset.UtcNow;
            caja.AbiertaPor = null;
            caja.IdUserCierre = idUserCierre;
            caja.EfectivoContado = dto.EfectivoContado is decimal contado ? decimal.Round(contado, 2) : null;
            caja.Version++;
            try
            {
                await db.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                throw Cambio();
            }
            return caja;
        }

        private async Task Totalizar(CierresCaja caja)
        {
            var t = await db.Bill.Where(b => b.IdCaja == caja.Id && b.Status == 1)
                .GroupBy(_ => 1)
                .Select(g => new
                {
                    Total = g.Sum(b => b.Total),
                    Efectivo = g.Sum(b => b.MontoEfectivo),
                    Tarjeta = g.Sum(b => b.MontoTarjeta),
                    Sinpe = g.Sum(b => b.MontoSinpe),
                    Tiquetes = g.Count()
                })
                .FirstOrDefaultAsync();

            caja.Total = t?.Total ?? 0;
            caja.MontoEfectivo = t?.Efectivo ?? 0;
            caja.MontoTarjeta = t?.Tarjeta ?? 0;
            caja.MontoSinpe = t?.Sinpe ?? 0;
            caja.TotalTiquetes = t?.Tiquetes ?? 0;
        }

        private static ReglaNegocioException YaAbierta() =>
            ReglaNegocioException.Conflicto("Ya tiene una caja abierta.");

        private static ReglaNegocioException Cambio() =>
            ReglaNegocioException.Conflicto("Las ventas de la caja cambiaron. Revise el resumen de nuevo.");
    }
}
