using System.Security.Claims;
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
    public class BillsController(
        IContenedorTrabajo contenedorTrabajo, VentasService ventas, ConsultasService consultas) : ControllerBase
    {
        private string IdUser => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

        /// <summary>Más recientes primero. Los días son de Costa Rica y ambos se incluyen.</summary>
        [HttpGet]
        public Task<PaginaDTO<Bill>> Get(DateOnly? desde, DateOnly? hasta, int pagina = 1, int tamano = 25) =>
            consultas.Facturas(desde, hasta, pagina, tamano);

        /// <summary>El período completo, sin páginas.</summary>
        [HttpGet("exportar")]
        public Task<List<Bill>> Exportar(DateOnly? desde, DateOnly? hasta) => consultas.TodasLasFacturas(desde, hasta);

        [HttpGet("{id:int}")]
        public ActionResult<Bill> Get(int id)
        {
            var bill = contenedorTrabajo.Bill.GetById(id);
            return bill == null ? NotFound() : bill;
        }

        [HttpPost]
        public Task<Bill> Post(VentaDTO venta) => ventas.Vender(venta, IdUser);

        [HttpPut("{id:int}/anular")]
        [Authorize(Roles = Roles.Admin)]
        public async Task<Response<Bill>> Anular(int id, AnularDTO dto) =>
            new(true, "Factura anulada con éxito", await ventas.Anular(id, dto.Motivo, IdUser));

        [HttpPut("{id:int}/activar")]
        [Authorize(Roles = Roles.Admin)]
        public async Task<Response<Bill>> Activar(int id) =>
            new(true, "Factura activada con éxito", await ventas.Activar(id));
    }
}
