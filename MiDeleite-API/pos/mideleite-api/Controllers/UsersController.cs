using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MiDeleite.AccessData.Data.Repository.IRepository;
using MiDeleite.Models;
using MiDeleite.Models.DTOs;
using mideleite_api.Custom;

namespace mideleite_api.Controllers
{
    [Route("api/[controller]")]
    [Authorize(Roles = Roles.Admin)]
    [ApiController]
    public class UsersController : ControllerBase
    {
        private readonly IContenedorTrabajo _contenedorTrabajo;
        private readonly Utilidades _utilidades;

        public UsersController(IContenedorTrabajo contenedorTrabajo, Utilidades utilidades)
        {
            _contenedorTrabajo = contenedorTrabajo;
            _utilidades = utilidades;
        }

        // GET
        [HttpGet]
        public IEnumerable<UserInfoDTO> Get()
        {
            return _contenedorTrabajo.User.GetAll().Select(UserInfoDTO.From);
        }

        [HttpGet("{id}")]
        public ActionResult<UserInfoDTO> Get(string id)
        {
            var user = _contenedorTrabajo.User.GetUserById(id);
            return user == null ? NotFound() : UserInfoDTO.From(user);
        }

        // POST
        [HttpPost]
        [NoEnDemo]
        public ActionResult<Response<UserInfoDTO>> Post([FromBody] UserSaveDTO dto)
        {
            if (!PasswordValida(dto.Password))
                return BadRequest(Error(MensajePassword));

            if (_contenedorTrabajo.User.GetUserById(dto.Id) != null)
                return Conflict(Error("Ya existe un usuario con esa identificación."));

            if (UserNameEnUso(dto))
                return Conflict(Error("El nombre de usuario ya está en uso."));

            var user = new User
            {
                Id = dto.Id,
                UserName = dto.UserName,
                Name = dto.Name,
                Role = dto.Role,
                Status = dto.Status
            };
            user.Password = _utilidades.HashPassword(user, dto.Password!);

            _contenedorTrabajo.User.Add(user);
            _contenedorTrabajo.Save();
            return Exito("Usuario agregado con éxito.", user);
        }

        [HttpPut("{id}")]
        [NoEnDemo]
        public ActionResult<Response<UserInfoDTO>> Put(string id, [FromBody] UserSaveDTO dto)
        {
            if (id != dto.Id)
                return BadRequest(Error("La identificación no se puede cambiar."));

            var user = _contenedorTrabajo.User.GetUserById(id);
            if (user == null)
                return NotFound(Error("El usuario no existe."));

            var cambiaPassword = !string.IsNullOrEmpty(dto.Password);
            if (cambiaPassword && !PasswordValida(dto.Password))
                return BadRequest(Error(MensajePassword));

            if (UserNameEnUso(dto))
                return Conflict(Error("El nombre de usuario ya está en uso."));

            if (EsUsuarioActual(id) && (dto.Role != Roles.Admin || dto.Status != 1))
                return BadRequest(Error("No puede quitarse a sí mismo el acceso de administrador."));

            user.UserName = dto.UserName;
            user.Name = dto.Name;
            user.Role = dto.Role;
            user.Status = dto.Status;
            if (cambiaPassword)
                user.Password = _utilidades.HashPassword(user, dto.Password!);

            _contenedorTrabajo.Save();
            return Exito("Usuario editado con éxito.", user);
        }

        [HttpPut("anular")]
        [NoEnDemo]
        public ActionResult<Response<UserInfoDTO>> ChangeStatus(UserInfoDTO dto)
        {
            var user = _contenedorTrabajo.User.GetUserById(dto.Id);
            if (user == null)
                return NotFound(Error("El usuario no existe."));

            if (EsUsuarioActual(dto.Id))
                return BadRequest(Error("No puede desactivar su propio usuario."));

            user.Status = dto.Status == 1 ? 0 : 1;
            _contenedorTrabajo.Save();
            return Exito($"Usuario {(user.Status == 1 ? "Habilitado" : "Anulado")} con Éxito", user);
        }

        private static readonly string MensajePassword =
            $"La contraseña debe tener al menos {UserSaveDTO.MinPassword} caracteres.";

        private static bool PasswordValida(string? password) =>
            !string.IsNullOrWhiteSpace(password) && password.Length >= UserSaveDTO.MinPassword;

        private bool UserNameEnUso(UserSaveDTO dto) =>
            _contenedorTrabajo.User.GetFirstOrDefaul(u => u.UserName == dto.UserName && u.Id != dto.Id) != null;

        private bool EsUsuarioActual(string id) => User.FindFirstValue(ClaimTypes.NameIdentifier) == id;

        private static Response<UserInfoDTO> Error(string mensaje) => new(false, mensaje, null!);

        private static Response<UserInfoDTO> Exito(string mensaje, User user) => new(true, mensaje, UserInfoDTO.From(user));
    }
}
