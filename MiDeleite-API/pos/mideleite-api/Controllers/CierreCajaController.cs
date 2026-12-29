using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using MiDeleite.AccessData.Data.Repository.IRepository;
using MiDeleite.Models;

namespace mideleite_api.Controllers
{
    [Route("api/[controller]")]
    [Authorize]
    [ApiController]
    public class CierreCajaController : ControllerBase
    {
        private readonly IContenedorTrabajo _contenedorTrabajo;
        public CierreCajaController(IContenedorTrabajo contenedorTrabajo)
        {
            _contenedorTrabajo = contenedorTrabajo;
        }


        [HttpGet]
        public IEnumerable<CierresCaja> Get()
        {
            return _contenedorTrabajo.CierreCaja.GetAll();
        }
       
        [HttpGet("{id}")]
        public CierresCaja Get(int id)
        {
            return _contenedorTrabajo.CierreCaja.GetById(id);
        }

        [HttpPost]
        public CierresCaja Post([FromBody] CierresCaja cierre)
        {
            TimeZoneInfo cstZone = TimeZoneInfo.FindSystemTimeZoneById("Central Standard Time");
            cierre.HoraApertura = TimeZoneInfo.ConvertTimeFromUtc(cierre.HoraApertura, cstZone).AddHours(-1);
            cierre.HoraCierre = TimeZoneInfo.ConvertTimeFromUtc(cierre.HoraCierre, cstZone).AddHours(-1);

            _contenedorTrabajo.CierreCaja.Add(cierre);
            _contenedorTrabajo.Save();

            var lst = _contenedorTrabajo.CierreCaja.GetAll();
            var ultimo = lst.LastOrDefault();
            return ultimo;
        }
    }
}
