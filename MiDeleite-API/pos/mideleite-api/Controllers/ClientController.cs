using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MiDeleite.AccessData.Data.Repository.IRepository;
using MiDeleite.Models;

// For more information on enabling Web API for empty projects, visit https://go.microsoft.com/fwlink/?LinkID=397860

namespace mideleite_api.Controllers
{
    [Route("api/[controller]")]
    [Authorize]
    [ApiController]
    public class ClientController : ControllerBase
    {

        private readonly IContenedorTrabajo _contenedorTrabajo;
        public ClientController(IContenedorTrabajo contenedorTrabajo)
        {
            _contenedorTrabajo = contenedorTrabajo;
        }

        // GET: api/<ClientController>
        [HttpGet]
        public IEnumerable<Client> Get()
        {
            return _contenedorTrabajo.Client.GetAll();
        }

        // GET api/<ClientController>/5
        [HttpGet("{id}")]
        public Client Get(int id)
        {
            return _contenedorTrabajo.Client.GetById(id);
        }

        // POST api/<ClientController>
        [HttpPost]
        public Client Post([FromBody] Client client)
        {
            try
            {
                _contenedorTrabajo.Client.Add(client);
                _contenedorTrabajo.Save();

                var lst = _contenedorTrabajo.Client.GetAll();
                var ultimo = lst.LastOrDefault();

                return ultimo;
            }
            catch (Exception ex)
            {
                var c = ex.ToString();
                return null;
            }              
        }

        [HttpPut("anular")]
        public Response<Client> ChangeStatus(Client client)
        {
            var msj = "";
            try
            {
                msj = client.Status == 1 ? "Anulado" : "Habilitado";


                client.Status = client.Status == 1 ? 0 : 1;

                _contenedorTrabajo.Client.ChangeStatus(client);
                _contenedorTrabajo.Save();
            }
            catch (Exception ex)
            {
                return new Response<Client>(false, "Error al anular cliente: " + ex.Message, client);
            }

            return new Response<Client>(true, "Cliente " + msj + " con Éxito", client);
        }

        // PUT api/<ClientController>/5
        [HttpPut("{id}")]
        public void Put( [FromBody] Client client)
        {
            _contenedorTrabajo.Client.Update(client);
            _contenedorTrabajo.Save();
        }

        // DELETE api/<ClientController>/5
        [HttpDelete("{id}")]
        public void Delete(int id)
        {
            _contenedorTrabajo.Client.Remove(id);
            _contenedorTrabajo.Save();
        }
    }
}
