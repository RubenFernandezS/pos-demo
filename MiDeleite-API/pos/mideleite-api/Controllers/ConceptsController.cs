using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MiDeleite.Models;
using mideleite_api.Servicios;

namespace mideleite_api.Controllers
{
    /// <summary>Solo lectura: las líneas se crean con la venta (POST /Bills).</summary>
    [Route("api/[controller]")]
    [Authorize]
    [ApiController]
    public class ConceptsController(ConsultasService consultas) : ControllerBase
    {
        [HttpGet("conceptBill/{id:int}")]
        public Task<List<Concept>> GetConceptsBill(int id) => consultas.Lineas(id);
    }
}
