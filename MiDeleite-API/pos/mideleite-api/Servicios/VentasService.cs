using Microsoft.EntityFrameworkCore;
using MiDeleite.AccessData.Data;
using MiDeleite.Models;
using MiDeleite.Models.DTOs;

namespace mideleite_api.Servicios
{
    public class VentasService(ApplicationDbContext db, ILogger<VentasService> logger)
    {
        private const int MaxCantidad = 1000;

        /// <summary>Guarda factura, líneas y existencias en una sola transacción.</summary>
        public Task<Bill> Vender(VentaDTO venta, string idUser)
        {
            Validar(venta);
            return Reintentos.Ejecutar(db, logger, async () =>
            {
                var repetida = await db.Bill.AsNoTracking().Include(b => b.Concepts)
                    .FirstOrDefaultAsync(b => b.ClaveVenta == venta.ClaveVenta);
                if (repetida != null)
                    return repetida.IdUser == idUser
                        ? repetida
                        : throw ReglaNegocioException.Conflicto("La venta ya fue registrada por otro usuario.");

                var caja = await db.CierresCaja.FirstOrDefaultAsync(c => c.AbiertaPor == idUser)
                    ?? throw ReglaNegocioException.Conflicto("Debe abrir la caja antes de vender.");
                caja.Version++;
                await db.SaveChangesAsync(); // bloquea la caja: sus ventas pasan de una en una

                if (!await db.Client.AnyAsync(c => c.Id == venta.IdClient && c.Status == 1))
                    throw ReglaNegocioException.Invalida("El cliente no existe o está inactivo.");

                var cantidades = venta.Lineas.GroupBy(l => l.IdProduct)
                    .ToDictionary(g => g.Key, g => g.Sum(l => l.Quantity));
                var productos = await Productos(cantidades.Keys);

                var bill = new Bill
                {
                    ClaveVenta = venta.ClaveVenta,
                    IdClient = venta.IdClient,
                    IdUser = idUser,
                    IdCaja = caja.Id,
                    Date = DateTimeOffset.UtcNow,
                    MontoEfectivo = venta.MontoEfectivo,
                    MontoTarjeta = venta.MontoTarjeta,
                    MontoSinpe = venta.MontoSinpe,
                    NoReferenciaTarjeta = venta.MontoTarjeta > 0 ? venta.NoReferenciaTarjeta!.Trim() : null,
                    NoReferenciaSinpe = venta.MontoSinpe > 0 ? venta.NoReferenciaSinpe!.Trim() : null
                };

                foreach (var (idProduct, cantidad) in cantidades)
                {
                    if (!productos.TryGetValue(idProduct, out var producto) || producto.Status != 1)
                        throw ReglaNegocioException.Conflicto($"El producto #{idProduct} ya no está disponible.");

                    Descontar(producto, cantidad);
                    bill.Concepts.Add(new Concept
                    {
                        IdProduct = idProduct,
                        Quantity = cantidad,
                        Price = producto.Price,
                        SubTotal = producto.Price * cantidad
                    });
                }

                bill.Total = bill.Concepts.Sum(c => c.SubTotal);
                if (venta.MontoEfectivo + venta.MontoTarjeta + venta.MontoSinpe != bill.Total)
                    throw ReglaNegocioException.Conflicto(
                        $"El pago no coincide con el total de la factura (₡{bill.Total:0.00}). " +
                        "Si cambió algún precio, vuelva a agregar los productos.");

                await db.SaveChangesAsync(); // existencias
                db.Bill.Add(bill);
                await db.SaveChangesAsync();
                return bill;
            });
        }

        public Task<Bill> Anular(int id, string? motivo, string idUser)
        {
            motivo = motivo?.Trim();
            if (string.IsNullOrEmpty(motivo))
                throw ReglaNegocioException.Invalida("Debe indicar el motivo de la anulación.");
            if (motivo.Length > AnularDTO.MaxMotivo)
                throw ReglaNegocioException.Invalida($"El motivo no puede exceder {AnularDTO.MaxMotivo} caracteres.");

            return CambiarEstado(id, 0, "La factura ya está anulada.", bill =>
            {
                bill.MotivoAnulacion = motivo;
                bill.IdUserAnulacion = idUser;
                bill.FechaAnulacion = DateTimeOffset.UtcNow;
            }, (producto, cantidad) => producto.Stock += cantidad);
        }

        public Task<Bill> Activar(int id) =>
            CambiarEstado(id, 1, "La factura ya está activa.", bill =>
            {
                bill.MotivoAnulacion = null;
                bill.IdUserAnulacion = null;
                bill.FechaAnulacion = null;
            }, Descontar);

        private Task<Bill> CambiarEstado(int id, int estado, string yaEsta, Action<Bill> cambios, Action<Product, int> existencias) =>
            Reintentos.Ejecutar(db, logger, async () =>
            {
                var bill = await db.Bill.Include(b => b.Concepts).FirstOrDefaultAsync(b => b.Id == id)
                    ?? throw ReglaNegocioException.NoExiste("La factura no existe.");
                if (bill.Status == estado)
                    throw ReglaNegocioException.Conflicto(yaEsta);

                // Las facturas sin caja son anteriores y nunca descontaron inventario
                if (bill.IdCaja != null)
                {
                    // Un cierre ya hecho no se modifica
                    var caja = await db.CierresCaja.FirstAsync(c => c.Id == bill.IdCaja);
                    if (caja.HoraCierre == null) caja.Version++;
                    await db.SaveChangesAsync();

                    var productos = await Productos(bill.Concepts.Select(c => c.IdProduct));
                    foreach (var linea in bill.Concepts)
                        existencias(productos[linea.IdProduct], linea.Quantity);
                    await db.SaveChangesAsync();
                }

                bill.Status = estado;
                cambios(bill);

                await db.SaveChangesAsync();
                return bill;
            });

        private Task<Dictionary<int, Product>> Productos(IEnumerable<int> ids)
        {
            var lista = ids.ToList();
            return db.Product.Where(p => lista.Contains(p.Id)).ToDictionaryAsync(p => p.Id);
        }

        private static void Descontar(Product producto, int cantidad)
        {
            if (producto.Stock < cantidad)
                throw ReglaNegocioException.Conflicto(
                    $"No hay existencias suficientes de {producto.Name}: quedan {producto.Stock}.");
            producto.Stock -= cantidad;
        }

        private static void Validar(VentaDTO v)
        {
            if (v.ClaveVenta == Guid.Empty)
                throw ReglaNegocioException.Invalida("Falta el identificador de la venta.");
            if (v.Lineas is not { Count: > 0 })
                throw ReglaNegocioException.Invalida("La factura no tiene productos.");
            if (v.Lineas.Any(l => l.Quantity is < 1 or > MaxCantidad))
                throw ReglaNegocioException.Invalida($"Las cantidades deben estar entre 1 y {MaxCantidad}.");
            if (v.MontoEfectivo < 0 || v.MontoTarjeta < 0 || v.MontoSinpe < 0)
                throw ReglaNegocioException.Invalida("Los montos no pueden ser negativos.");
            if (v.MontoTarjeta > 0) ValidarReferencia(v.NoReferenciaTarjeta, "de la tarjeta");
            if (v.MontoSinpe > 0) ValidarReferencia(v.NoReferenciaSinpe, "de Sinpe");
        }

        private static void ValidarReferencia(string? referencia, string metodo)
        {
            if (string.IsNullOrWhiteSpace(referencia))
                throw ReglaNegocioException.Invalida($"Falta el número de referencia {metodo}.");
            if (referencia.Trim().Length > Bill.MaxReferencia)
                throw ReglaNegocioException.Invalida(
                    $"El número de referencia {metodo} no puede exceder {Bill.MaxReferencia} caracteres.");
        }
    }
}
