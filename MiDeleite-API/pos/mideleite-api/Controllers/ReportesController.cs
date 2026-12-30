using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MiDeleite.Models.DTOs;
using mideleite_api.Servicios;

namespace mideleite_api.Controllers
{
    [Route("api/[controller]")]
    [Authorize]
    [ApiController]
    public class ReportesController(ConsultasService consultas) : ControllerBase
    {
        /// <summary>Totales y productos vendidos entre dos días de Costa Rica, ambos incluidos.</summary>
        [HttpGet("ventas")]
        public Task<ReporteVentasDTO> Ventas(DateOnly? desde, DateOnly? hasta) => consultas.Ventas(desde, hasta);
    }
}
