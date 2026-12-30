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
    public class BillsController(IContenedorTrabajo contenedorTrabajo, VentasService ventas) : ControllerBase
    {
        private string IdUser => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

        [HttpGet]
        public IEnumerable<Bill> Get()
        {
            var nombres = contenedorTrabajo.User.GetAll().ToDictionary(u => u.Id, u => u.Name);
            var bills = contenedorTrabajo.Bill.GetAll().ToList();
            foreach (var bill in bills.Where(b => b.IdUser != null))
                bill.Cajero = nombres.GetValueOrDefault(bill.IdUser!);
            return bills;
        }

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
