using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MiDeleite.AccessData.Data.Repository.IRepository;
using MiDeleite.Models;
using MiDeleite.Models.DTOs;
using mideleite_api.Custom;

namespace mideleite_api.Controllers
{
    [Route("api/[controller]")]
    [AllowAnonymous] //Para acceso público
    [ApiController]
    public class AccessController : ControllerBase
    {
        private readonly IContenedorTrabajo _contenedorTrabajo;
        private readonly Utilidades _utilidades;

        public AccessController(IContenedorTrabajo contenedorTrabajo, Utilidades utilidades)
        {
            _contenedorTrabajo = contenedorTrabajo;
            _utilidades = utilidades;
        }

        [HttpPost]
        [Route("Login")]
        public IActionResult Login(LoginDTO loginDTO)
        {
            var user = _contenedorTrabajo.User.GetFirstOrDefaul(u => u.UserName == loginDTO.UserName);

            // Mismo mensaje en todos los casos para no revelar qué usuarios existen
            if (user == null || user.Status != 1 || !_utilidades.VerificarPassword(user, loginDTO.Password))
            {
                return Unauthorized(new Response<UserDTO>(false, "Usuario o contraseña incorrectos", null!));
            }

            var userDTO = new UserDTO
            {
                Id = user.Id,
                Name = user.UserName,
                UserName = user.UserName,
                Role = user.Role,
                Token = _utilidades.GenerarJWT(user),
                Status = user.Status
            };
            return Ok(new Response<UserDTO>(true, "Login Exitoso", userDTO));
        }
    }
}
