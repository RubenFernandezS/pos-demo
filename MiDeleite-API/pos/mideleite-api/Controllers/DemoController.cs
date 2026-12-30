using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using mideleite_api.Custom;

namespace mideleite_api.Controllers
{
    /// <summary>Le dice a la App si es una demostración y con qué usuarios entrar.</summary>
    [Route("api/[controller]")]
    [AllowAnonymous]
    [ApiController]
    public class DemoController(IConfiguration configuracion) : ControllerBase
    {
        [HttpGet]
        public object Get() => Demo.Activo(configuracion)
            ? new { Activo = true, Demo.HorasReinicio, Demo.Admin, Demo.Cajero, Demo.Clave }
            : new { Activo = false };
    }
}
