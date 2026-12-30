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

    private static readonly byte[] Png = [0x89, .. "PNG\r\n\u001a\n"u8, 0, 0, 0, 13];

    private static Task<HttpResponseMessage> Subir(HttpClient c, byte[] archivo) =>
        c.PutAsync(Url + "/logo", new MultipartFormDataContent { { new ByteArrayContent(archivo), "archivo", "logo.png" } });

    [Fact]
    public async Task El_logo_se_ve_sin_sesion_y_solo_lo_cambia_el_administrador()
    {
        var anonimo = _api.CreateClient();
        var jefe = await _api.Como("jefe");
        Assert.Equal(HttpStatusCode.NotFound, (await anonimo.GetAsync(Url + "/logo")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Subir(anonimo, Png)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await Subir(await _api.Como("cajero"), Png)).StatusCode);

        (await Subir(jefe, Png)).EnsureSuccessStatusCode();
        var logo = await anonimo.GetAsync(Url + "/logo");
        Assert.Equal("image/png", logo.Content.Headers.ContentType!.MediaType);
        Assert.Equal(Png, await logo.Content.ReadAsByteArrayAsync());

        // Si no cambió, no se vuelve a enviar
        var repetida = new HttpRequestMessage(HttpMethod.Get, Url + "/logo");
        repetida.Headers.IfNoneMatch.Add(logo.Headers.ETag!);
        Assert.Equal(HttpStatusCode.NotModified, (await anonimo.SendAsync(repetida)).StatusCode);

        // Guardar los demás datos no lo quita
        (await jefe.PutAsJsonAsync(Url, new { nombre = "Uno" })).EnsureSuccessStatusCode();
        var negocio = await jefe.GetFromJsonAsync<JsonElement>(Url);
        Assert.True(negocio.GetProperty("tieneLogo").GetBoolean());
        Assert.False(negocio.TryGetProperty("logo", out _));

        (await jefe.DeleteAsync(Url + "/logo")).EnsureSuccessStatusCode();
        Assert.Equal(HttpStatusCode.NotFound, (await anonimo.GetAsync(Url + "/logo")).StatusCode);
    }

    [Fact]
    public async Task El_logo_debe_ser_una_imagen_y_no_pesar_de_mas()
    {
        var jefe = await _api.Como("jefe");
        Assert.Equal(HttpStatusCode.BadRequest, (await Subir(jefe, "<svg onload='alert(1)'/>"u8.ToArray())).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Subir(jefe, [.. Png, .. new byte[600 * 1024]])).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await jefe.PutAsync(Url + "/logo", new MultipartFormDataContent { { new StringContent("x"), "otro" } })).StatusCode);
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
