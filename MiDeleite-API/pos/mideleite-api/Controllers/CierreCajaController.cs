using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MiDeleite.AccessData.Data.Repository.IRepository;
using MiDeleite.Models;
using MiDeleite.Models.DTOs;
using mideleite_api.Servicios;

namespace mideleite_api.Controllers
{
    [Route("api/[controller]")]
    [Authorize]
    [ApiController]
    public class CierreCajaController(IContenedorTrabajo contenedorTrabajo, CajaService caja) : ControllerBase
    {
        private string IdUser => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

        /// <summary>Cajas ya cerradas.</summary>
        [HttpGet]
        public IEnumerable<CierresCaja> Get()
        {
            var nombres = contenedorTrabajo.User.GetAll().ToDictionary(u => u.Id, u => u.Name);
            var cierres = contenedorTrabajo.CierreCaja.GetAll(c => c.HoraCierre != null).ToList();
            foreach (var cierre in cierres.Where(c => c.IdUser != null))
                cierre.Cajero = nombres.GetValueOrDefault(cierre.IdUser!);
            return cierres;
        }

        /// <summary>Caja abierta del usuario; 204 si no tiene.</summary>
        [HttpGet("actual")]
        public Task<CierresCaja?> Actual() => caja.Actual(IdUser);

        [HttpPost("abrir")]
        public Task<CierresCaja> Abrir(AbrirCajaDTO dto) => caja.Abrir(dto.MontoApertura, IdUser);

        [HttpPost("cerrar")]
        public Task<CierresCaja> Cerrar(CerrarCajaDTO dto) => caja.Cerrar(dto.Version, IdUser);
    }
}
