using Microsoft.EntityFrameworkCore;
using MiDeleite.AccessData.Data;
using MiDeleite.Models;
using MiDeleite.Models.DTOs;

namespace mideleite_api.Servicios
{
    /// <summary>Listados por páginas y reportes. Los días son de Costa Rica.</summary>
    public class ConsultasService(ApplicationDbContext db)
    {
        private const int MaxTamano = 100;
        private static readonly TimeSpan CostaRica = TimeSpan.FromHours(-6); // no usa horario de verano

        public async Task<PaginaDTO<Bill>> Facturas(DateOnly? desde, DateOnly? hasta, int pagina, int tamano)
        {
            var res = await Paginar(EnRango(desde, hasta)
                .OrderByDescending(b => b.Date).ThenByDescending(b => b.Id), pagina, tamano);
            await PonerNombres(res.Items);
            return res;
        }

        public async Task<List<Bill>> TodasLasFacturas(DateOnly? desde, DateOnly? hasta)
        {
            var bills = await EnRango(desde, hasta)
                .OrderByDescending(b => b.Date).ThenByDescending(b => b.Id).ToListAsync();
            await PonerNombres(bills);
            return bills;
        }

        public async Task<ReporteVentasDTO> Ventas(DateOnly? desde, DateOnly? hasta)
        {
            var activas = EnRango(desde, hasta).Where(b => b.Status == 1);

            var reporte = await activas.GroupBy(_ => 1)
                .Select(g => new ReporteVentasDTO
                {
                    Total = g.Sum(b => b.Total),
                    Efectivo = g.Sum(b => b.MontoEfectivo),
                    Tarjeta = g.Sum(b => b.MontoTarjeta),
                    Sinpe = g.Sum(b => b.MontoSinpe)
                })
                .FirstOrDefaultAsync() ?? new ReporteVentasDTO();

            var cantidades = await (
                from c in db.Concept
                join b in activas on c.IdBill equals b.Id
                group c.Quantity by c.IdProduct into g
                select new { IdProduct = g.Key, Cantidad = g.Sum() }).ToListAsync();
            var nombres = await NombresProductos(cantidades.Select(c => c.IdProduct));
            reporte.Productos = cantidades
                .Select(c => new ProductoVendidoDTO { Nombre = nombres[c.IdProduct], Cantidad = c.Cantidad })
                .OrderByDescending(p => p.Cantidad).ThenBy(p => p.Nombre)
                .ToList();
            return reporte;
        }

        public async Task<List<Concept>> Lineas(int idBill)
        {
            var lineas = await db.Concept.AsNoTracking().Where(c => c.IdBill == idBill).OrderBy(c => c.Id).ToListAsync();
            var nombres = await NombresProductos(lineas.Select(l => l.IdProduct));
            foreach (var linea in lineas)
                linea.Producto = nombres.GetValueOrDefault(linea.IdProduct);
            return lineas;
        }

        public async Task<PaginaDTO<CierresCaja>> Cierres(DateOnly? desde, DateOnly? hasta, int pagina, int tamano)
        {
            var (inicio, fin) = Limites(desde, hasta);
            var consulta = db.CierresCaja.AsNoTracking().Where(c => c.HoraCierre != null);
            if (inicio != null) consulta = consulta.Where(c => c.HoraCierre >= inicio);
            if (fin != null) consulta = consulta.Where(c => c.HoraCierre < fin);

            var res = await Paginar(consulta
                .OrderByDescending(c => c.HoraCierre).ThenByDescending(c => c.Id), pagina, tamano);
            await PonerNombres(res.Items);
            return res;
        }

        /// <param name="bajas">Solo los activos con existencias en el mínimo o por debajo.</param>
        public Task<PaginaDTO<Product>> Productos(string? buscar, bool bajas, int pagina, int tamano)
        {
            var consulta = db.Product.AsNoTracking();
            if (bajas) consulta = consulta.Where(p => p.Status == 1 && p.Stock <= p.StockMinimo);
            if (!string.IsNullOrWhiteSpace(buscar))
            {
                buscar = buscar.Trim();
                consulta = consulta.Where(p => p.Name.Contains(buscar) || p.Description.Contains(buscar));
            }
            return Paginar(consulta.OrderBy(p => p.Id), pagina, tamano);
        }

        public Task<PaginaDTO<Client>> Clientes(string? buscar, int pagina, int tamano)
        {
            var consulta = db.Client.AsNoTracking();
            if (!string.IsNullOrWhiteSpace(buscar))
            {
                buscar = buscar.Trim();
                consulta = consulta.Where(c =>
                    c.Name.Contains(buscar) || c.Cedula.Contains(buscar) || c.PhoneNumber.Contains(buscar));
            }
            return Paginar(consulta.OrderByDescending(c => c.Id), pagina, tamano);
        }

        public async Task PonerNombres(List<CierresCaja> cajas)
        {
            var nombres = await NombresUsuarios(cajas.SelectMany(c => new[] { c.IdUser, c.IdUserCierre }));
            foreach (var caja in cajas)
            {
                caja.Cajero = nombres.GetValueOrDefault(caja.IdUser ?? "");
                caja.CajeroCierre = nombres.GetValueOrDefault(caja.IdUserCierre ?? "");
            }
        }

        private async Task PonerNombres(List<Bill> bills)
        {
            var usuarios = await NombresUsuarios(bills.Select(b => b.IdUser));
            var ids = bills.Select(b => b.IdClient).Distinct().ToList();
            var clientes = await db.Client.Where(c => ids.Contains(c.Id))
                .Select(c => new { c.Id, c.Name }).ToDictionaryAsync(c => c.Id, c => c.Name);
            foreach (var bill in bills)
            {
                bill.Cajero = usuarios.GetValueOrDefault(bill.IdUser ?? "");
                bill.Cliente = clientes.GetValueOrDefault(bill.IdClient);
            }
        }

        private Task<Dictionary<string, string>> NombresUsuarios(IEnumerable<string?> idsUsuarios)
        {
            var ids = idsUsuarios.OfType<string>().Distinct().ToList();
            return db.User.Where(u => ids.Contains(u.Id))
                .Select(u => new { u.Id, u.Name }).ToDictionaryAsync(u => u.Id, u => u.Name);
        }

        private Task<Dictionary<int, string>> NombresProductos(IEnumerable<int> idsProductos)
        {
            var ids = idsProductos.Distinct().ToList();
            return db.Product.Where(p => ids.Contains(p.Id))
                .Select(p => new { p.Id, p.Name }).ToDictionaryAsync(p => p.Id, p => p.Name);
        }

        private IQueryable<Bill> EnRango(DateOnly? desde, DateOnly? hasta)
        {
            var (inicio, fin) = Limites(desde, hasta);
            var consulta = db.Bill.AsNoTracking();
            if (inicio != null) consulta = consulta.Where(b => b.Date >= inicio);
            if (fin != null) consulta = consulta.Where(b => b.Date < fin);
            return consulta;
        }

        /// <summary>Inicio del primer día y del siguiente al último, en UTC.</summary>
        private static (DateTimeOffset?, DateTimeOffset?) Limites(DateOnly? desde, DateOnly? hasta)
        {
            static DateTimeOffset Inicio(DateOnly dia) =>
                new DateTimeOffset(dia.ToDateTime(TimeOnly.MinValue), CostaRica).ToUniversalTime();

            return (desde is { Year: < 9999 } d ? Inicio(d) : null,
                hasta is { Year: < 9999 } h ? Inicio(h.AddDays(1)) : null);
        }

        /// <summary>Una página fuera de rango devuelve la más cercana que exista.</summary>
        private static async Task<PaginaDTO<T>> Paginar<T>(IQueryable<T> consulta, int pagina, int tamano)
        {
            tamano = Math.Clamp(tamano, 1, MaxTamano);
            var total = await consulta.CountAsync();
            var ultima = Math.Max(1, (total + tamano - 1) / tamano);
            pagina = Math.Clamp(pagina, 1, ultima);
            return new PaginaDTO<T>
            {
                Items = await consulta.Skip((pagina - 1) * tamano).Take(tamano).ToListAsync(),
                Total = total,
                Pagina = pagina,
                Tamano = tamano
            };
        }
    }
}
