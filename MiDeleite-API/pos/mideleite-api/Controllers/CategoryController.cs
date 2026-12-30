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
    public class CategoryController(IContenedorTrabajo contenedorTrabajo) : ControllerBase
    {
        [HttpGet]
        public IEnumerable<Category> Get() => contenedorTrabajo.Category.GetAll();

        [HttpPost]
        [Authorize(Roles = Roles.Admin)]
        public Category Post(CategoriaSaveDTO dto)
        {
            var categoria = new Category { Name = dto.Name! };
            contenedorTrabajo.Category.Add(categoria);
            contenedorTrabajo.Save();
            return categoria;
        }

        [HttpPut("{id:int}")]
        [Authorize(Roles = Roles.Admin)]
        public Category Put(int id, CategoriaSaveDTO dto)
        {
            var categoria = contenedorTrabajo.Category.GetById(id)
                ?? throw ReglaNegocioException.NoExiste("La categoría no existe.");
            categoria.Name = dto.Name!;
            contenedorTrabajo.Save();
            return categoria;
        }

        [HttpDelete("{id:int}")]
        [Authorize(Roles = Roles.Admin)]
        public void Delete(int id) => contenedorTrabajo.Category.Eliminar(id, contenedorTrabajo, "La categoría");
    }
}
