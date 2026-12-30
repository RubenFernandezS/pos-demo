using System.Net;
using System.Net.Http.Json;
using Xunit;

namespace MiDeleite.Tests;

public class AccesoTests : IDisposable
{
    private readonly ApiFactory _api = new();

    public AccesoTests() => _api.Sembrar();

    public void Dispose() => _api.Dispose();

    private static object Usuario(string id, string nombre, string rol = "user", string? clave = null) =>
        new { id, userName = nombre, name = nombre, role = rol, status = 1, password = clave };

    private Task<HttpResponseMessage> Login(string usuario, string clave) => _api.Login(usuario, clave);

    private Task<HttpClient> Como(string usuario) => _api.Como(usuario);

    [Theory]
    [InlineData("jefe", "otra-clave")]
    [InlineData("jefe", "")]
    [InlineData("no-existe", ApiFactory.Clave)]
    [InlineData("inactivo", ApiFactory.Clave)]
    [InlineData("sha", "string")]
    [InlineData("plano", "texto plano!")]
    [InlineData("vacio", "")]
    public async Task Login_rechaza(string usuario, string clave) =>
        Assert.Equal(HttpStatusCode.Unauthorized, (await Login(usuario, clave)).StatusCode);

    [Fact]
    public async Task Registro_publico_ya_no_existe()
    {
        var r = await _api.CreateClient().PostAsJsonAsync("/api/Access/Registrar", Usuario("9", "x", "admin", "12345678"));
        Assert.Equal(HttpStatusCode.NotFound, r.StatusCode);
    }

    [Theory]
    [InlineData("GET", "/api/Users")]
    [InlineData("POST", "/api/Users")]
    [InlineData("PUT", "/api/Users/2")]
    [InlineData("PUT", "/api/Users/anular")]
    [InlineData("PUT", "/api/Bills/1/anular")]
    [InlineData("PUT", "/api/Bills/1/activar")]
    [InlineData("POST", "/api/Products")]
    [InlineData("PUT", "/api/Products/1")]
    [InlineData("PUT", "/api/Products/anular")]
    [InlineData("POST", "/api/Category")]
    public async Task Cajero_403_y_anonimo_401(string metodo, string ruta)
    {
        HttpRequestMessage Peticion() => new(new HttpMethod(metodo), ruta) { Content = JsonContent.Create(new { }) };
        var cajero = await Como("cajero");
        Assert.Equal(HttpStatusCode.Forbidden, (await cajero.SendAsync(Peticion())).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _api.CreateClient().SendAsync(Peticion())).StatusCode);
    }

    [Fact]
    public async Task Listado_no_expone_claves()
    {
        var admin = await Como("jefe");
        var json = await admin.GetStringAsync("/api/Users");
        Assert.Contains("cajero", json);
        Assert.DoesNotContain("password", json, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Crear_editar_y_cambiar_clave()
    {
        var admin = await Como("jefe");
        async Task<HttpStatusCode> Crear(object u) => (await admin.PostAsJsonAsync("/api/Users", u)).StatusCode;
        async Task<HttpStatusCode> Editar(object u) => (await admin.PutAsJsonAsync("/api/Users/9", u)).StatusCode;

        Assert.Equal(HttpStatusCode.BadRequest, await Crear(Usuario("9", "nuevo")));
        Assert.Equal(HttpStatusCode.OK, await Crear(Usuario("9", "nuevo", clave: "primera-clave")));
        Assert.Equal(HttpStatusCode.Conflict, await Crear(Usuario("8", "nuevo", clave: "primera-clave")));

        // Editar sin clave conserva la actual
        Assert.Equal(HttpStatusCode.OK, await Editar(Usuario("9", "nuevo", clave: "")));
        Assert.Equal(HttpStatusCode.OK, (await Login("nuevo", "primera-clave")).StatusCode);

        Assert.Equal(HttpStatusCode.OK, await Editar(Usuario("9", "nuevo", clave: "segunda-clave")));
        Assert.Equal(HttpStatusCode.Unauthorized, (await Login("nuevo", "primera-clave")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await Login("nuevo", "segunda-clave")).StatusCode);
    }

    [Fact]
    public async Task Desactivar_corta_la_sesion_abierta()
    {
        var cajero = await Como("cajero");
        var admin = await Como("jefe");
        var r = await admin.PutAsJsonAsync("/api/Users/anular", Usuario("2", "cajero"));
        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await cajero.GetAsync("/api/Products")).StatusCode);
    }

    [Fact]
    public async Task Admin_no_puede_bloquearse_a_si_mismo()
    {
        var admin = await Como("jefe");
        var desactivar = await admin.PutAsJsonAsync("/api/Users/anular", Usuario("1", "jefe", "admin"));
        var degradar = await admin.PutAsJsonAsync("/api/Users/1", Usuario("1", "jefe", "user"));
        Assert.Equal(HttpStatusCode.BadRequest, desactivar.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, degradar.StatusCode);
    }

    [Theory]
    [InlineData("https://permitido.test", true)]
    [InlineData("https://otro.test", false)]
    public async Task Cors_solo_origenes_configurados(string origen, bool permitido)
    {
        var p = new HttpRequestMessage(HttpMethod.Get, "/api/Products");
        p.Headers.Add("Origin", origen);
        var r = await _api.CreateClient().SendAsync(p);
        Assert.Equal(permitido, r.Headers.Contains("Access-Control-Allow-Origin"));
    }

    [Fact]
    public async Task Swagger_no_es_publico_fuera_de_desarrollo()
    {
        var r = await _api.CreateClient().GetAsync("/swagger/v1/swagger.json");
        Assert.Equal(HttpStatusCode.NotFound, r.StatusCode);
    }
}
