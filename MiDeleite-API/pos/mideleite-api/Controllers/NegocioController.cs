using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MiDeleite.AccessData.Data.Repository.IRepository;
using MiDeleite.Models;
using MiDeleite.Models.DTOs;
using mideleite_api.Custom;

namespace mideleite_api.Controllers
{
    /// <summary>Datos del negocio para los tiquetes. Los lee cualquier usuario.</summary>
    [Route("api/[controller]")]
    [Authorize]
    [ApiController]
    public class NegocioController(IContenedorTrabajo contenedorTrabajo) : ControllerBase
    {
        // Mientras nadie los guarde, salen los valores por defecto
        [HttpGet]
        public Negocio Get() => contenedorTrabajo.Negocio.GetById(Negocio.IdUnico) ?? new Negocio();

        [HttpPut]
        [Authorize(Roles = Roles.Admin)]
        public Negocio Put(NegocioSaveDTO dto)
        {
            var negocio = contenedorTrabajo.Negocio.GetById(Negocio.IdUnico);
            if (negocio == null)
            {
                negocio = new Negocio();
                contenedorTrabajo.Negocio.Add(negocio);
            }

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
    }
}
