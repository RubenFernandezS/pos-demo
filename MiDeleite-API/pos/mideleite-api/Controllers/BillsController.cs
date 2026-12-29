using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MiDeleite.AccessData.Data.Repository.IRepository;
using MiDeleite.Models;
using mideleite_api.Custom;

// For more information on enabling Web API for empty projects, visit https://go.microsoft.com/fwlink/?LinkID=397860

namespace mideleite_api.Controllers
{
    [Route("api/[controller]")]
    [Authorize]
    [ApiController]
    public class BillsController : ControllerBase
    {
        private readonly IContenedorTrabajo _contenedorTrabajo;
        public BillsController(IContenedorTrabajo contenedorTrabajo)
        {
            _contenedorTrabajo = contenedorTrabajo;
        }


        // GET: api/<BillsController>
        [HttpGet]
        public IEnumerable<Bill> Get()
        {
            return _contenedorTrabajo.Bill.GetAll();
        }

        // GET api/<BillsController>/5
        [HttpGet("{id}")]
        public Bill Get(int id)
        {
            return _contenedorTrabajo.Bill.GetById(id);
        }

        // POST api/<BillsController>
        [HttpPost]
        public Bill Post([FromBody] Bill bill)
        {
           // bill.Date = DateTimeOffset.Now;
            bill.Date = DateTime.Now;

            _contenedorTrabajo.Bill.Add(bill);
            _contenedorTrabajo.Save();

            var lst = _contenedorTrabajo.Bill.GetAll();
            var ultima = lst.LastOrDefault();
            return ultima;
        }

        [HttpGet("date")]
        public DateTimeOffset GetDate()
        {
            return DateTimeOffset.Now;
        }

        [HttpPut("anular")]
        [Authorize(Roles = Roles.Admin)]
        public Response<Bill> ChangeStatus(Bill bill)
        {
            var msj = "";
            try
            {
                msj = bill.Status == 1 ? "Anulada" : "Habilitada";


                bill.Status = bill.Status == 1 ? 0 : 1;

                _contenedorTrabajo.Bill.ChangeStatus(bill);
                _contenedorTrabajo.Save();
            }
            catch (Exception ex)
            {
                return new Response<Bill>(false, "Error al anular factura: " + ex.Message, bill);
            }

            return new Response<Bill>(true, "Factura " + msj + " con Éxito" , bill); 
        }

        // PUT api/<BillsController>/5
        [HttpPut("{id}")]
        [Authorize(Roles = Roles.Admin)]
        public void Put(int id, [FromBody] Bill bill)
        {
            _contenedorTrabajo.Bill.Update(bill);
            _contenedorTrabajo.Save();
        }

        // DELETE api/<BillsController>/5
        [HttpDelete("{id}")]
        [Authorize(Roles = Roles.Admin)]
        public void Delete(int id)
        {
            _contenedorTrabajo.Bill.Remove(id);
            _contenedorTrabajo.Save();
        }
    }
}
