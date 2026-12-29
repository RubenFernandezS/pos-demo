using System.Net;
using System.Net.Http.Json;
using mideleite_api.Custom;
using Xunit;

namespace MiDeleite.Tests;

public class ComandosUsuarioTests : IDisposable
{
    private readonly ApiFactory _api = new();
    private readonly TextReader _entrada = Console.In;

    public ComandosUsuarioTests() => _api.Sembrar();

    public void Dispose()
    {
        Console.SetIn(_entrada);
        _api.Dispose();
    }

    private int Ejecutar(string clave, params string[] args)
    {
        Console.SetIn(new StringReader(clave));
        return ComandosUsuario.Ejecutar(args, _api.Services);
    }

    private async Task<HttpStatusCode> Login(string usuario, string clave) =>
        (await _api.CreateClient().PostAsJsonAsync("/api/Access/Login", new { userName = usuario, password = clave })).StatusCode;

    [Fact]
    public async Task Reset_password_recupera_un_usuario_antiguo()
    {
        Assert.Equal(0, Ejecutar("clave-nueva-1", "reset-password", "sha"));
        Assert.Equal(HttpStatusCode.OK, await Login("sha", "clave-nueva-1"));
    }

    [Fact]
    public async Task Create_admin_crea_un_usuario_que_puede_entrar()
    {
        Assert.Equal(0, Ejecutar("clave-nueva-1", "create-admin", "99", "primero"));
        Assert.Equal(HttpStatusCode.OK, await Login("primero", "clave-nueva-1"));
    }

    [Fact]
    public void Rechaza_datos_invalidos()
    {
        Assert.Equal(1, Ejecutar("clave-nueva-1", "reset-password", "no-existe"));
        Assert.Equal(1, Ejecutar("corta", "reset-password", "sha"));
        Assert.Equal(1, Ejecutar("clave-nueva-1", "create-admin", "1", "repetido"));
        Assert.Equal(1, Ejecutar("clave-nueva-1", "create-admin"));
    }
}
