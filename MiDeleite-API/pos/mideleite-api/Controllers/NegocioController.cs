using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MiDeleite.AccessData.Data.Repository.IRepository;
using MiDeleite.Models;
using MiDeleite.Models.DTOs;
using mideleite_api.Custom;
using mideleite_api.Servicios;
using Microsoft.Net.Http.Headers;
using System.Security.Cryptography;

namespace mideleite_api.Controllers
{
    /// <summary>Datos del negocio para los tiquetes. Los lee cualquier usuario.</summary>
    [Route("api/[controller]")]
    [Authorize]
    [ApiController]
    public class NegocioController(IContenedorTrabajo contenedorTrabajo) : ControllerBase
    {
        private const int MaxLogo = 512 * 1024; // La App lo reduce antes de enviarlo

        // Mientras nadie los guarde, salen los valores por defecto
        [HttpGet]
        public Negocio Get() => contenedorTrabajo.Negocio.GetById(Negocio.IdUnico) ?? new Negocio();

        [HttpPut]
        [NoEnDemo]
        [Authorize(Roles = Roles.Admin)]
        public Negocio Put(NegocioSaveDTO dto)
        {
            var negocio = ParaModificar();
            negocio.Nombre = dto.Nombre!.Trim();
            negocio.Propietario = dto.Propietario?.Trim() ?? "";
            negocio.Cedula = dto.Cedula?.Trim() ?? "";
            negocio.Direccion = dto.Direccion?.Trim() ?? "";
            negocio.Telefono = dto.Telefono?.Trim() ?? "";
            negocio.Email = dto.Email?.Trim() ?? "";
            negocio.Mensaje = dto.Mensaje?.Trim() ?? "";
            contenedorTrabajo.Save();
            return negocio;
        }

        /// <summary>Sin sesión, porque se ve en la pantalla de entrada.</summary>
        [HttpGet("logo")]
        [AllowAnonymous]
        public IActionResult GetLogo()
        {
            var logo = contenedorTrabajo.Negocio.GetById(Negocio.IdUnico)?.Logo;
            var tipo = TipoImagen(logo);
            if (tipo == null) return NotFound();

            // El navegador lo guarda, pero pregunta si cambió
            Response.Headers.CacheControl = "no-cache";
            Response.Headers.XContentTypeOptions = "nosniff";
            var huella = new EntityTagHeaderValue($"\"{Convert.ToHexString(SHA256.HashData(logo!))}\"");
            return File(logo!, tipo, null, huella);
        }

        [HttpPut("logo")]
        [NoEnDemo]
        [Authorize(Roles = Roles.Admin)]
        [RequestSizeLimit(2 * MaxLogo)]
        public void PutLogo(IFormFile archivo)
        {
            if (archivo.Length > MaxLogo)
                throw ReglaNegocioException.Invalida($"El logo no puede pesar más de {MaxLogo / 1024} KB.");
            using var memoria = new MemoryStream();
            archivo.CopyTo(memoria);
            var logo = memoria.ToArray();
            if (TipoImagen(logo) == null)
                throw ReglaNegocioException.Invalida("El logo debe ser una imagen PNG, JPG o WebP.");

            ParaModificar().Logo = logo;
            contenedorTrabajo.Save();
        }

        [HttpDelete("logo")]
        [NoEnDemo]
        [Authorize(Roles = Roles.Admin)]
        public void DeleteLogo()
        {
            ParaModificar().Logo = null;
            contenedorTrabajo.Save();
        }

        private Negocio ParaModificar()
        {
            var negocio = contenedorTrabajo.Negocio.GetById(Negocio.IdUnico);
            if (negocio == null)
            {
                negocio = new Negocio();
                contenedorTrabajo.Negocio.Add(negocio);
            }
            return negocio;
        }

        // Por el contenido, no por lo que diga el navegador. SVG no: puede llevar código.
        private static string? TipoImagen(ReadOnlySpan<byte> b)
        {
            if (b.Length > 8 && b[0] == 0x89 && b[1..].StartsWith("PNG\r\n"u8)) return "image/png";
            if (b.Length > 3 && b[0] == 0xFF && b[1] == 0xD8 && b[2] == 0xFF) return "image/jpeg";
            if (b.Length > 12 && b.StartsWith("RIFF"u8) && b[8..].StartsWith("WEBP"u8)) return "image/webp";
            return null;
        }
    }
}
