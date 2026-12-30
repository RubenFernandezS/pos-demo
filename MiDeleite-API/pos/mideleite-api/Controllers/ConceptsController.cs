using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MiDeleite.AccessData.Data.Repository.IRepository;
using MiDeleite.Models;

namespace mideleite_api.Controllers
{
    /// <summary>Solo lectura: las líneas se crean con la venta (POST /Bills).</summary>
    [Route("api/[controller]")]
    [Authorize]
    [ApiController]
    public class ConceptsController(IContenedorTrabajo contenedorTrabajo) : ControllerBase
    {
        [HttpGet("conceptBill/{id:int}")]
        public IEnumerable<Concept> GetConceptsBill(int id) =>
            contenedorTrabajo.Concept.GetAll(c => c.IdBill == id);
    }
}
