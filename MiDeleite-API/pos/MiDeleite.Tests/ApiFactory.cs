using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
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
    public bool Demo { get; init; }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:DefaultConnection", "server=no-se-usa");
        builder.UseSetting("Jwt:Key", new string('x', 64));
        builder.UseSetting("Cors:AllowedOrigins:0", "https://permitido.test");
        if (Demo) builder.UseSetting("Demo:Activo", "true");
        builder.ConfigureServices(services =>
        {
            services.RemoveAll<DbContextOptions<ApplicationDbContext>>();
            services.RemoveAll<IDbContextOptionsConfiguration<ApplicationDbContext>>();
            services.AddDbContext<ApplicationDbContext>(o => o.UseInMemoryDatabase(_db)
                .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning)));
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
        db.Client.Add(new Client { Id = 1, Name = "Sin Cliente", Cedula = "0", PhoneNumber = "0", Type = "Fisico", Email = "", Address = "" });
        db.Category.Add(new Category { Id = 1, Name = "Helados" });
        db.Product.AddRange(
            new Product { Id = 1, Name = "Cono", Description = "", Price = 500.10m, Cost = 400, Stock = 5, IdCategory = 1 },
            new Product { Id = 2, Name = "Pepsi", Description = "", Price = 1200, Cost = 1000, Stock = 5, IdCategory = 1 },
            new Product { Id = 3, Name = "Retirado", Description = "", Price = 100, Cost = 50, Stock = 5, IdCategory = 1, Status = 0 });
        // Factura anterior a la caja en el servidor: no descontó inventario
        db.Bill.Add(new Bill
        {
            Id = 1, IdClient = 1, Total = 1200, MontoEfectivo = 1200, Status = 1,
            Concepts = [new Concept { IdProduct = 2, Quantity = 1, Price = 1200, SubTotal = 1200 }]
        });
        db.SaveChanges();
    }

    public Task<HttpResponseMessage> Login(string usuario, string clave) =>
        CreateClient().PostAsJsonAsync("/api/Access/Login", new { userName = usuario, password = clave });

    /// <summary>Cliente HTTP con la sesión de ese usuario.</summary>
    public async Task<HttpClient> Como(string usuario, string clave = Clave)
    {
        var r = await Login(usuario, clave);
        r.EnsureSuccessStatusCode();
        var json = await r.Content.ReadFromJsonAsync<JsonElement>();
        var c = CreateClient();
        c.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue(
            "Bearer", json.GetProperty("data").GetProperty("token").GetString());
        return c;
    }

    public T Db<T>(Func<ApplicationDbContext, T> consulta)
    {
        using var scope = Services.CreateScope();
        return consulta(scope.ServiceProvider.GetRequiredService<ApplicationDbContext>());
    }
}
