using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using MiDeleite.AccessData.Data;
using MiDeleite.Models;
using mideleite_api.Custom;

namespace MiDeleite.Tests;

/// <summary>API completa en memoria: no usa MySQL ni secretos reales.</summary>
public class ApiFactory : WebApplicationFactory<Program>
{
    public const string Clave = "clave-de-prueba";
    private readonly string _db = Guid.NewGuid().ToString();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:DefaultConnection", "server=no-se-usa");
        builder.UseSetting("Jwt:Key", new string('x', 64));
        builder.UseSetting("Cors:AllowedOrigins:0", "https://permitido.test");
        builder.ConfigureServices(services =>
        {
            services.RemoveAll<DbContextOptions<ApplicationDbContext>>();
            services.RemoveAll<IDbContextOptionsConfiguration<ApplicationDbContext>>();
            services.AddDbContext<ApplicationDbContext>(o => o.UseInMemoryDatabase(_db));
        });
    }

    public void Sembrar()
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var util = scope.ServiceProvider.GetRequiredService<Utilidades>();

        void Agregar(string id, string nombre, string rol, int estado, string? guardada = null)
        {
            var u = new User { Id = id, UserName = nombre, Name = nombre, Role = rol, Status = estado, Password = "" };
            u.Password = guardada ?? util.HashPassword(u, Clave);
            db.User.Add(u);
        }

        Agregar("1", "jefe", "admin", 1);
        Agregar("2", "cajero", "user", 1);
        Agregar("3", "inactivo", "user", 0);
        // Formatos que dejaba la versión anterior
        Agregar("4", "sha", "user", 1, Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes("string"))).ToLower());
        Agregar("5", "plano", "user", 1, "texto plano!");
        Agregar("6", "vacio", "user", 1, "");
        db.Bill.Add(new Bill { Id = 1, IdClient = 1, Total = 10, Status = 1 });
        db.SaveChanges();
    }
}
