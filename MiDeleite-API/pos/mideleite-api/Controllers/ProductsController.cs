using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MiDeleite.AccessData.Data.Repository.IRepository;
using MiDeleite.Models;
using MiDeleite.Models.DTOs;
using mideleite_api.Custom;
using mideleite_api.Servicios;

namespace mideleite_api.Controllers
{
    [Route("api/[controller]")]
    [Authorize]
    [ApiController]
    public class ProductsController(
        IContenedorTrabajo contenedorTrabajo, ProductosService productos, ConsultasService consultas) : ControllerBase
    {
        /// <summary>Todos, para el punto de venta.</summary>
        [HttpGet]
        public IEnumerable<Product> Get() => contenedorTrabajo.Product.GetAll();

        [HttpGet("listado")]
        public Task<PaginaDTO<Product>> Listado(
            string? buscar, bool bajas = false, int pagina = 1, int tamano = 25) =>
            consultas.Productos(buscar, bajas, pagina, tamano);

        [HttpGet("{id:int}")]
        public Product Get(int id) =>
            contenedorTrabajo.Product.GetById(id) ?? throw ReglaNegocioException.NoExiste("El producto no existe.");

        [HttpPost]
        [Authorize(Roles = Roles.Admin)]
        public async Task<Response<Product>> Post(ProductoSaveDTO dto) =>
            new(true, "Producto agregado con éxito.", await productos.Crear(dto));

        [HttpPut("{id:int}")]
        [Authorize(Roles = Roles.Admin)]
        public async Task<Response<Product>> Put(int id, ProductoSaveDTO dto) =>
            new(true, "Producto editado con éxito.", await productos.Editar(id, dto));

        [HttpPut("anular")]
        [Authorize(Roles = Roles.Admin)]
        public async Task<Response<Product>> ChangeStatus(CambiarEstadoDTO dto)
        {
            var producto = await productos.CambiarEstado(dto);
            return new(true, $"Producto {(producto.Status == 1 ? "habilitado" : "anulado")} con éxito", producto);
        }

        [HttpDelete("{id:int}")]
        [Authorize(Roles = Roles.Admin)]
        public void Delete(int id) => contenedorTrabajo.Product.Eliminar(id, contenedorTrabajo, "El producto");
    }
}
