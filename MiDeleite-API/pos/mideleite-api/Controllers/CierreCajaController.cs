using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MiDeleite.Models;
using MiDeleite.Models.DTOs;
using mideleite_api.Custom;
using mideleite_api.Servicios;

namespace mideleite_api.Controllers
{
    [Route("api/[controller]")]
    [Authorize]
    [ApiController]
    public class CierreCajaController(ConsultasService consultas, CajaService caja) : ControllerBase
    {
        private string IdUser => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

        /// <summary>Cajas ya cerradas.</summary>
        [HttpGet]
        public Task<PaginaDTO<CierresCaja>> Get(DateOnly? desde, DateOnly? hasta, int pagina = 1, int tamano = 25) =>
            consultas.Cierres(desde, hasta, pagina, tamano);

        /// <summary>Cajas abiertas de todos los usuarios.</summary>
        [HttpGet("abiertas")]
        [Authorize(Roles = Roles.Admin)]
        public async Task<List<CierresCaja>> Abiertas()
        {
            var cajas = await caja.Abiertas();
            await consultas.PonerNombres(cajas);
            return cajas;
        }

        /// <summary>Caja abierta del usuario; 204 si no tiene.</summary>
        [HttpGet("actual")]
        public Task<CierresCaja?> Actual() => caja.Actual(IdUser);

        [HttpPost("abrir")]
        public Task<CierresCaja> Abrir(AbrirCajaDTO dto) => caja.Abrir(dto.MontoApertura, IdUser);

        [HttpPost("cerrar")]
        public Task<CierresCaja> Cerrar(CerrarCajaDTO dto) => caja.Cerrar(dto.Version, IdUser);

        /// <summary>Cierra la caja de otro usuario, por ejemplo uno desactivado.</summary>
        [HttpPost("{id:int}/cerrar")]
        [Authorize(Roles = Roles.Admin)]
        public Task<CierresCaja> CerrarOtra(int id, CerrarCajaDTO dto) => caja.CerrarOtra(id, dto.Version, IdUser);
    }
}
