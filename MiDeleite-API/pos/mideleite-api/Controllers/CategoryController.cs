using Microsoft.AspNetCore.Authorization;
﻿using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration.Json;
using MiDeleite.AccessData.Data.Repository.IRepository;
using MiDeleite.Models;
using mideleite_api.Custom;

namespace mideleite_api.Controllers
{
    [Route("api/[controller]")]
    [Authorize]
    [ApiController]
    public class CategoryController : ControllerBase
    {
        private readonly IContenedorTrabajo _contenedorTrabajo;
        public CategoryController(IContenedorTrabajo contenedorTrabajo) 
        { 
            _contenedorTrabajo = contenedorTrabajo;
        }
        // GET: api/<CategoryController>
        [HttpGet]
        public IEnumerable<Category> Get()
        {
            return _contenedorTrabajo.Category.GetAll().ToList();
        }

        [HttpPost]
        [Authorize(Roles = Roles.Admin)]
        public void Post([FromBody] Category category)
        {
            _contenedorTrabajo.Category.Add(category);
            _contenedorTrabajo.Save();
        }

        [HttpPut("{id}")]
        [Authorize(Roles = Roles.Admin)]
        public void Put(int id, [FromBody] Category category)
        {
            _contenedorTrabajo.Category.Update(category);
            _contenedorTrabajo.Save();
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = Roles.Admin)]
        public void Delete(int id)
        {
            _contenedorTrabajo.Category.Remove(id);
            _contenedorTrabajo.Save();
        }
    }
}
