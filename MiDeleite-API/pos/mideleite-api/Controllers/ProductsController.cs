using Microsoft.AspNetCore.Authentication.JwtBearer;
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
    public class ProductsController : ControllerBase
    {
        private readonly IContenedorTrabajo _contenedorTrabajo;
        public ProductsController(IContenedorTrabajo contenedorTrabajo)
        {
            _contenedorTrabajo = contenedorTrabajo;
        }

        // GET: api/<ProductsController>
        [HttpGet]
        public IEnumerable<Product> Get()
        {
            return _contenedorTrabajo.Product.GetAll().ToList();
        }

        // GET api/<ProductsController>/5
        [HttpGet("{id}")]
        public Product Get(int id)
        {
            return _contenedorTrabajo.Product.GetById(id);
        }

        // POST api/<ProductsController>
        [HttpPost]
        [Authorize(Roles = Roles.Admin)]
        public Response<Product>  Post([FromBody] Product product)
        {
            try
            {
                _contenedorTrabajo.Product.Add(product);
                _contenedorTrabajo.Save();
                var lst = _contenedorTrabajo.Product.GetAll();
                var p = lst.LastOrDefault();
                return new Response<Product>(true, "Producto agregado con éxito. ", p);
            } catch (Exception ex)
            {
                Console.WriteLine(ex);
                return new Response<Product>( false, "Error al agregar el producto: " + ex.Message, null);
            }
        }

        // PUT api/<ProductsController>/5
        [HttpPut("{id}")]
        [Authorize(Roles = Roles.Admin)]
        public Response<Product> Put( [FromBody] Product product)
        {
            try
            {
                _contenedorTrabajo.Product.Update(product);
                _contenedorTrabajo.Save();

                var p = _contenedorTrabajo.Product.GetById(product.Id);
                return new Response<Product>(true, "Producto agregado con éxito. ", p);
            }
            catch (Exception ex)
            {
                return new Response<Product>(false, "Error al editar el producto: " + ex.Message, null);
            }        
        }

        [HttpPut("anular")]
        [Authorize(Roles = Roles.Admin)]
        public Response<Product> ChangeStatus(Product product)
        {
            var msj = "";
            try
            {
                msj = product.Status == 1 ? "Anulado" : "Habilitado";

                product.Status = product.Status == 1 ? 0 : 1;

                _contenedorTrabajo.Product.ChangeStatus(product);
                _contenedorTrabajo.Save();
            }
            catch (Exception ex)
            {
                return new Response<Product>(false, "Error al anular el producto: " + ex.Message, product);
            }
            return new Response<Product>(true, "Producto " + msj + " con Éxito", product);
        }

        // DELETE api/<ProductsController>/5
        [HttpDelete("{id}")]
        [Authorize(Roles = Roles.Admin)]
        public void Delete(int id)
        {
            _contenedorTrabajo.Product.Remove(id);
            _contenedorTrabajo.Save();
        }
    }
}
