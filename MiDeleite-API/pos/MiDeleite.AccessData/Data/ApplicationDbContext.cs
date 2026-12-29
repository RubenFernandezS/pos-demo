using MiDeleite.Models;
using Microsoft.EntityFrameworkCore;
using MiDeleite.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;


namespace MiDeleite.AccessData.Data
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
        {
            
        }
        //Agregar los modelos
        public DbSet<Category> Category { get; set; }
        public DbSet<Client> Client { get; set; }
        public DbSet<Product> Product { get; set; }
        public DbSet<Bill> Bill { get; set; }
        public DbSet<Concept> Concept { get; set; }
        public DbSet<CierresCaja> CierresCaja { get; set; }
        public DbSet<User> User { get; set; }

    }
}
