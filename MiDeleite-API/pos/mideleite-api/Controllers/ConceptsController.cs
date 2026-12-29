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
    public class ConceptsController : ControllerBase
    {
        private readonly IContenedorTrabajo _contenedorTrabajo;
        public ConceptsController (IContenedorTrabajo contenedorTrabajo)
        {
            _contenedorTrabajo = contenedorTrabajo;
        }

        // GET: api/<ConceptsController>
        [HttpGet]
        public IEnumerable<Concept> Get()
        {
            return _contenedorTrabajo.Concept.GetAll();
        }

        // GET api/<ConceptsController>/5
        [HttpGet("{id}")]
        public Concept Get(int id)
        {
            return _contenedorTrabajo.Concept.GetById(id);
        }

        [HttpGet("conceptBill/{id}")]
        public IEnumerable<Concept> getConceptsBill(int id)
        {
            var lst = _contenedorTrabajo.Concept.GetAll();

            var x = lst.Where(x => x.IdBill == id);
            return x; 
        }

        // POST api/<ConceptsController>
        [HttpPost]
        public void Post([FromBody] Concept concept)
        {
            _contenedorTrabajo.Concept.Add(concept);
            _contenedorTrabajo.Save();
        }

        // PUT api/<ConceptsController>/5
        [HttpPut("{id}")]
        [Authorize(Roles = Roles.Admin)]
        public void Put(int id, [FromBody] Concept concept)
        {
            _contenedorTrabajo.Concept.Update(concept);
            _contenedorTrabajo.Save();
        }

        // DELETE api/<ConceptsController>/5
        [HttpDelete("{id}")]
        [Authorize(Roles = Roles.Admin)]
        public void Delete(int id)
        {
            _contenedorTrabajo.Concept.Remove(id);
            _contenedorTrabajo.Save();
        }
    }
}
