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
    public class ClientController(IContenedorTrabajo contenedorTrabajo, ConsultasService consultas) : ControllerBase
    {
        private const int SinCliente = 1; // el que usan las ventas por defecto

        /// <summary>Todos, para el punto de venta.</summary>
        [HttpGet]
        public IEnumerable<Client> Get() => contenedorTrabajo.Client.GetAll();

        [HttpGet("listado")]
        public Task<PaginaDTO<Client>> Listado(string? buscar, int pagina = 1, int tamano = 25) =>
            consultas.Clientes(buscar, pagina, tamano);

        [HttpGet("{id:int}")]
        public Client Get(int id) =>
            contenedorTrabajo.Client.GetById(id) ?? throw ReglaNegocioException.NoExiste("El cliente no existe.");

        [HttpPost]
        public Client Post(ClienteSaveDTO dto)
        {
            var cliente = new Client();
            Copiar(dto, cliente);
            contenedorTrabajo.Client.Add(cliente);
            contenedorTrabajo.Save();
            return cliente;
        }

        [HttpPut("{id:int}")]
        public Client Put(int id, ClienteSaveDTO dto)
        {
            var cliente = Get(id);
            if (dto.Status != 1) NoEsSinCliente(id);
            Copiar(dto, cliente);
            contenedorTrabajo.Save();
            return cliente;
        }

        [HttpPut("anular")]
        public Response<Client> ChangeStatus(CambiarEstadoDTO dto)
        {
            var cliente = Get(dto.Id);
            if (dto.Status == 1) NoEsSinCliente(dto.Id);
            cliente.Status = dto.Status == 1 ? 0 : 1;
            contenedorTrabajo.Save();
            return new(true, $"Cliente {(cliente.Status == 1 ? "habilitado" : "anulado")} con éxito", cliente);
        }

        [HttpDelete("{id:int}")]
        [Authorize(Roles = Roles.Admin)]
        public void Delete(int id)
        {
            NoEsSinCliente(id);
            contenedorTrabajo.Client.Eliminar(id, contenedorTrabajo, "El cliente");
        }

        private static void NoEsSinCliente(int id)
        {
            if (id == SinCliente)
                throw ReglaNegocioException.Conflicto("Este cliente se usa en las ventas sin cliente y debe seguir activo.");
        }

        private static void Copiar(ClienteSaveDTO dto, Client cliente)
        {
            cliente.Name = dto.Name!;
            cliente.Cedula = dto.Cedula!;
            cliente.PhoneNumber = dto.PhoneNumber!;
            cliente.Type = dto.Type!;
            cliente.Email = dto.Email ?? "";
            cliente.Address = dto.Address ?? "";
            cliente.Status = dto.Status;
        }
    }
}
