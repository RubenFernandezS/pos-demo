using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using mideleite_api.Custom;
using mideleite_api.Servicios;
using MySqlConnector;
using Xunit;

namespace MiDeleite.Tests;

public class DemoTests : IDisposable
{
    private readonly ApiFactory _api = new() { Demo = true };

    public void Dispose() => _api.Dispose();

    [Theory]
    [InlineData("server=x;database=mideleite", "mideleite_demo")]
    [InlineData("server=x;database=mideleite_demo", "mideleite_demo")]
    [InlineData("server=x", "mideleite_demo")]
    public void Nunca_usa_la_base_configurada(string conexion, string esperada) =>
        Assert.Equal(esperada, new MySqlConnectionStringBuilder(Demo.Conexion(conexion)).Database);

    [Fact]
    public async Task Sin_el_modo_activo_no_publica_claves_ni_reinicia()
    {
        using var normal = new ApiFactory();
        var json = await normal.CreateClient().GetFromJsonAsync<JsonElement>("/api/Demo");
        Assert.False(json.GetProperty("activo").GetBoolean());
        Assert.False(json.TryGetProperty("clave", out _));
        Assert.Empty(normal.Services.GetServices<IHostedService>().OfType<DemoReinicio>());
        Assert.Equal(0, normal.Db(db => db.User.Count()));
    }

    [Fact]
    public async Task Se_entra_con_los_usuarios_publicados()
    {
        var json = await _api.CreateClient().GetFromJsonAsync<JsonElement>("/api/Demo");
        foreach (var rol in new[] { "admin", "cajero" })
        {
            var r = await _api.Login(json.GetProperty(rol).GetString()!, json.GetProperty("clave").GetString()!);
            Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        }
    }

    [Fact]
    public async Task No_se_cambian_usuarios_ni_datos_del_negocio()
    {
        var admin = await _api.Como(Demo.Admin, Demo.Clave);
        var usuario = new { id = "2", userName = "cajero", name = "X", role = "admin", status = 1, password = "otra-clave-1" };
        HttpResponseMessage[] respuestas =
        [
            await admin.PostAsJsonAsync("/api/Users", usuario),
            await admin.PutAsJsonAsync("/api/Users/2", usuario),
            await admin.PutAsJsonAsync("/api/Users/anular", usuario),
            await admin.PutAsJsonAsync("/api/Negocio", new { nombre = "X" }),
            await admin.PutAsync("/api/Negocio/logo", new MultipartFormDataContent { { new ByteArrayContent([1]), "archivo", "x" } }),
            await admin.DeleteAsync("/api/Negocio/logo"),
        ];
        foreach (var r in respuestas)
        {
            Assert.Equal(HttpStatusCode.Forbidden, r.StatusCode);
            Assert.Contains("demostración", (await r.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("message").GetString());
        }
        // Lo demás sí se puede probar
        (await admin.GetAsync("/api/Users")).EnsureSuccessStatusCode();
        (await admin.PostAsJsonAsync("/api/CierreCaja/abrir", new { montoApertura = 1000 })).EnsureSuccessStatusCode();
    }

    [Fact]
    public async Task El_reinicio_borra_lo_de_los_visitantes_y_los_totales_cuadran()
    {
        var admin = await _api.Como(Demo.Admin, Demo.Clave);
        _api.Db(db =>
        {
            db.Category.Add(new() { Name = "De un visitante" });
            db.Product.First(p => p.Id == 1).Status = 0;
            return db.SaveChanges();
        });

        await _api.Services.GetServices<IHostedService>().OfType<DemoReinicio>().Single().Reiniciar();

        Assert.Equal(4, _api.Db(db => db.Category.Count()));
        Assert.Equal(1, _api.Db(db => db.Product.Single(p => p.Id == 1).Status));
        Assert.Equal(30, _api.Db(db => db.CierresCaja.Count(c => c.HoraCierre != null)));
        foreach (var b in _api.Db(db => db.Bill.ToList()))
        {
            Assert.Equal(b.Total, b.MontoEfectivo + b.MontoTarjeta + b.MontoSinpe);
            Assert.True(b.Date <= DateTimeOffset.UtcNow);
        }
        foreach (var c in _api.Db(db => db.CierresCaja.Where(c => c.HoraCierre != null).ToList()))
            Assert.Equal(c.Total, _api.Db(db => db.Bill.Where(b => b.IdCaja == c.Id && b.Status == 1).Sum(b => b.Total)));

        // La sesión abierta sigue sirviendo
        (await admin.GetAsync("/api/Users")).EnsureSuccessStatusCode();
    }
}
