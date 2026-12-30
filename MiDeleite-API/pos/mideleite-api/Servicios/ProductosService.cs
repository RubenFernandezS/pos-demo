using Microsoft.EntityFrameworkCore;
using MiDeleite.AccessData.Data;
using MiDeleite.Models;
using MiDeleite.Models.DTOs;

namespace mideleite_api.Servicios
{
    public class ProductosService(ApplicationDbContext db, ILogger<ProductosService> logger)
    {
        public async Task<Product> Crear(ProductoSaveDTO dto)
        {
            var producto = new Product { Stock = dto.Stock };
            await Copiar(dto, producto);
            db.Product.Add(producto);
            await db.SaveChangesAsync();
            return producto;
        }

        // Una venta simultánea cambia Stock, que es token de concurrencia: se reintenta
        public Task<Product> Editar(int id, ProductoSaveDTO dto) => Reintentos.Ejecutar(db, logger, async () =>
        {
            if (dto.StockAnterior is not int anterior)
                throw ReglaNegocioException.Invalida("Faltan las existencias que mostraba el formulario.");

            var producto = await Buscar(id);
            await Copiar(dto, producto);

            // Solo se tocan si el usuario las cambió
            if (dto.Stock != anterior)
            {
                if (producto.Stock != anterior)
                    throw ReglaNegocioException.Conflicto(
                        $"Las existencias cambiaron de {anterior} a {producto.Stock} mientras editaba. " +
                        "Cierre el formulario y vuelva a abrirlo para ajustarlas.");
                producto.Stock = dto.Stock;
            }

            await db.SaveChangesAsync();
            return producto;
        });

        public Task<Product> CambiarEstado(CambiarEstadoDTO dto) => Reintentos.Ejecutar(db, logger, async () =>
        {
            var producto = await Buscar(dto.Id);
            producto.Status = dto.Status == 1 ? 0 : 1;
            await db.SaveChangesAsync();
            return producto;
        });

        private async Task<Product> Buscar(int id) =>
            await db.Product.FirstOrDefaultAsync(p => p.Id == id)
            ?? throw ReglaNegocioException.NoExiste("El producto no existe.");

        private async Task Copiar(ProductoSaveDTO dto, Product producto)
        {
            if (!await db.Category.AnyAsync(c => c.Id == dto.IdCategory))
                throw ReglaNegocioException.Invalida("Seleccione una categoría válida.");

            producto.Name = dto.Name!;
            producto.Description = dto.Description!;
            producto.Price = dto.Price;
            producto.Cost = dto.Cost;
            producto.StockMinimo = dto.StockMinimo ?? producto.StockMinimo;
            producto.IdCategory = dto.IdCategory;
            producto.Status = dto.Status;
        }
    }
}
