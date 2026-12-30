using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Xunit;

namespace MiDeleite.Tests;

public class NegocioTests : IDisposable
{
    private readonly ApiFactory _api = new();

    public NegocioTests() => _api.Sembrar();

    public void Dispose() => _api.Dispose();

    private const string Url = "/api/Negocio";

    [Fact]
    public async Task El_administrador_los_cambia_y_todos_los_leen()
    {
        var jefe = await _api.Como("jefe");
        var cajero = await _api.Como("cajero");
        var inicial = await cajero.GetFromJsonAsync<JsonElement>(Url);
        Assert.Equal("MiDeleite", inicial.GetProperty("nombre").GetString());

        // Dos veces: la primera crea la fila y la segunda la modifica
        (await jefe.PutAsJsonAsync(Url, new { nombre = "Uno", cedula = "1", mensaje = "Hola" })).EnsureSuccessStatusCode();
        (await jefe.PutAsJsonAsync(Url, new { nombre = " Dos ", telefono = "8888" })).EnsureSuccessStatusCode();

        var negocio = await cajero.GetFromJsonAsync<JsonElement>(Url);
        Assert.Equal("Dos", negocio.GetProperty("nombre").GetString());
        Assert.Equal("8888", negocio.GetProperty("telefono").GetString());
        Assert.Equal("", negocio.GetProperty("cedula").GetString());
        Assert.Equal("", negocio.GetProperty("mensaje").GetString());
        Assert.Equal(1, _api.Db(db => db.Negocio.Count()));
    }

    [Fact]
    public async Task Rechaza_a_quien_no_puede_y_lo_no_valido()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await _api.CreateClient().GetAsync(Url)).StatusCode);
        var cajero = await _api.Como("cajero");
        Assert.Equal(HttpStatusCode.Forbidden, (await cajero.PutAsJsonAsync(Url, new { nombre = "x" })).StatusCode);

        var jefe = await _api.Como("jefe");
        Assert.Equal(HttpStatusCode.BadRequest, (await jefe.PutAsJsonAsync(Url, new { nombre = " " })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await jefe.PutAsJsonAsync(Url, new { nombre = "x", cedula = new string('1', 21) })).StatusCode);
        Assert.Equal(0, _api.Db(db => db.Negocio.Count()));
    }
}
