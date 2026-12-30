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
            ExigirNombreLibre(dto.Name!, 0);
            var categoria = new Category { Name = dto.Name!.Trim() };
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
            ExigirNombreLibre(dto.Name!, id);
            categoria.Name = dto.Name!.Trim();
            contenedorTrabajo.Save();
            return categoria;
        }

        [HttpDelete("{id:int}")]
        [Authorize(Roles = Roles.Admin)]
        public void Delete(int id) => contenedorTrabajo.Category.Eliminar(id, contenedorTrabajo, "La categoría");

        private void ExigirNombreLibre(string nombre, int id)
        {
            var repetida = contenedorTrabajo.Category.GetAll().Any(c =>
                c.Id != id && string.Equals(c.Name.Trim(), nombre.Trim(), StringComparison.CurrentCultureIgnoreCase));
            if (repetida) throw ReglaNegocioException.Conflicto($"Ya existe la categoría {nombre.Trim()}.");
        }
    }
}
