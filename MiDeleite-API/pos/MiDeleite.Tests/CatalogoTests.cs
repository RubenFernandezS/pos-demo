using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using MiDeleite.Models;
using Xunit;

namespace MiDeleite.Tests;

public class CatalogoTests : IDisposable
{
    private readonly ApiFactory _api = new();

    public CatalogoTests() => _api.Sembrar();

    public void Dispose() => _api.Dispose();

    private static object Producto(int stock, int? stockAnterior, string name = "Cono", int idCategory = 1) =>
        new { name, description = "d", price = 600, cost = 400, stock, stockAnterior, idCategory, status = 1 };

    private static object Cliente(string name = "Ana", int status = 1) =>
        new { name, cedula = "1", phoneNumber = "2", type = "Físico", email = "", address = "", status };

    private static async Task Rechazada(HttpResponseMessage r, HttpStatusCode codigo, string mensaje)
    {
        Assert.Equal(codigo, r.StatusCode);
        var json = await r.Content.ReadFromJsonAsync<JsonElement>();
        Assert.False(json.GetProperty("success").GetBoolean());
        Assert.Contains(mensaje, json.GetProperty("message").GetString());
    }

    private Product EnBase(int id) => _api.Db(db => db.Product.Single(p => p.Id == id));

    [Fact]
    public async Task Editar_producto_no_pisa_las_existencias()
    {
        var c = await _api.Como("jefe");
        // El formulario se abrió con 8 y desde entonces se vendieron 3: hoy hay 5
        (await c.PutAsJsonAsync("/api/Products/1", Producto(8, 8, "Cono grande"))).EnsureSuccessStatusCode();
        Assert.Equal(5, EnBase(1).Stock);
        Assert.Equal("Cono grande", EnBase(1).Name);

        // Un ajuste a mano sobre un valor viejo se rechaza completo
        await Rechazada(await c.PutAsJsonAsync("/api/Products/1", Producto(20, 8, "Otro")), HttpStatusCode.Conflict, "de 8 a 5");
        Assert.Equal("Cono grande", EnBase(1).Name);

        (await c.PutAsJsonAsync("/api/Products/1", Producto(20, 5))).EnsureSuccessStatusCode();
        Assert.Equal(20, EnBase(1).Stock);
        await Rechazada(await c.PutAsJsonAsync("/api/Products/1", Producto(3, null)), HttpStatusCode.BadRequest, "existencias");
    }

    [Fact]
    public async Task Los_errores_del_catalogo_usan_codigo_y_mensaje()
    {
        var c = await _api.Como("jefe");
        await Rechazada(await c.PostAsJsonAsync("/api/Products", Producto(1, null, "")), HttpStatusCode.BadRequest, "nombre es requerido");
        await Rechazada(await c.PostAsJsonAsync("/api/Products", Producto(1, null, "x", 99)), HttpStatusCode.BadRequest, "categoría");
        await Rechazada(await c.PutAsJsonAsync("/api/Products/99", Producto(1, 1)), HttpStatusCode.NotFound, "no existe");
        await Rechazada(await c.PostAsJsonAsync("/api/Client", Cliente("")), HttpStatusCode.BadRequest, "nombre es requerido");
        await Rechazada(await c.PutAsJsonAsync("/api/Client/99", Cliente()), HttpStatusCode.NotFound, "no existe");
        await Rechazada(await c.GetAsync("/api/Client/99"), HttpStatusCode.NotFound, "no existe");
        await Rechazada(await c.PostAsJsonAsync("/api/Users", new { id = "9" }), HttpStatusCode.BadRequest, "rol es requerido");
    }

    [Fact]
    public async Task Crear_devuelve_el_registro_nuevo_y_eliminar_borra()
    {
        var c = await _api.Como("jefe");
        var cliente = await (await c.PostAsJsonAsync("/api/Client", Cliente())).Content.ReadFromJsonAsync<Client>();
        Assert.Equal("Ana", cliente!.Name);
        var id = _api.Db(db => db.Client.Single(x => x.Name == "Ana").Id);
        Assert.Equal(id, cliente.Id);

        var cajero = await _api.Como("cajero");
        Assert.Equal(HttpStatusCode.Forbidden, (await cajero.DeleteAsync($"/api/Client/{id}")).StatusCode);
        (await c.DeleteAsync($"/api/Client/{id}")).EnsureSuccessStatusCode();
        Assert.False(_api.Db(db => db.Client.Any(x => x.Id == id)));
        await Rechazada(await c.DeleteAsync($"/api/Client/{id}"), HttpStatusCode.NotFound, "no existe");
    }

    [Fact]
    public async Task El_cliente_por_defecto_no_se_desactiva_ni_se_borra()
    {
        var c = await _api.Como("jefe");
        await Rechazada(await c.PutAsJsonAsync("/api/Client/anular", new { id = 1, status = 1 }), HttpStatusCode.Conflict, "sin cliente");
        await Rechazada(await c.PutAsJsonAsync("/api/Client/1", Cliente("x", 0)), HttpStatusCode.Conflict, "sin cliente");
        await Rechazada(await c.DeleteAsync("/api/Client/1"), HttpStatusCode.Conflict, "sin cliente");
    }

    [Fact]
    public async Task Listado_busca_y_pagina()
    {
        var c = await _api.Como("cajero");
        var p = await c.GetFromJsonAsync<JsonElement>("/api/Products/listado?pagina=2&tamano=2");
        Assert.Equal(3, p.GetProperty("total").GetInt32());
        Assert.Equal("Retirado", Assert.Single(p.GetProperty("items").EnumerateArray()).GetProperty("name").GetString());

        // Una página que ya no existe devuelve la última
        p = await c.GetFromJsonAsync<JsonElement>("/api/Products/listado?pagina=50&tamano=2");
        Assert.Equal(2, p.GetProperty("pagina").GetInt32());

        p = await c.GetFromJsonAsync<JsonElement>("/api/Products/listado?buscar=Pep");
        Assert.Equal(2, Assert.Single(p.GetProperty("items").EnumerateArray()).GetProperty("id").GetInt32());
    }

    [Fact]
    public async Task Existencias_bajas_segun_el_minimo_de_cada_producto()
    {
        var c = await _api.Como("jefe");
        async Task<int[]> Bajas() => (await c.GetFromJsonAsync<JsonElement>("/api/Products/listado?bajas=true"))
            .GetProperty("items").EnumerateArray().Select(p => p.GetProperty("id").GetInt32()).ToArray();

        // Los dos activos tienen 5, igual al mínimo por defecto; el inactivo no cuenta
        Assert.Equal(new[] { 1, 2 }, await Bajas());

        var datos = new { name = "Cono", description = "d", price = 600, cost = 400, stock = 5, stockAnterior = 5, stockMinimo = 4, idCategory = 1, status = 1 };
        (await c.PutAsJsonAsync("/api/Products/1", datos)).EnsureSuccessStatusCode();
        Assert.Equal(new[] { 2 }, await Bajas());

        // Sin el dato se conserva el que tenía
        (await c.PutAsJsonAsync("/api/Products/1", Producto(5, 5))).EnsureSuccessStatusCode();
        Assert.Equal(4, EnBase(1).StockMinimo);
    }

    [Fact]
    public async Task Categorias_sin_nombres_repetidos()
    {
        var c = await _api.Como("jefe");
        var nueva = await (await c.PostAsJsonAsync("/api/Category", new { name = " Bebidas " })).Content.ReadFromJsonAsync<Category>();
        Assert.Equal("Bebidas", nueva!.Name);
        await Rechazada(await c.PostAsJsonAsync("/api/Category", new { name = "HELADOS" }), HttpStatusCode.Conflict, "Ya existe");
        await Rechazada(await c.PutAsJsonAsync($"/api/Category/{nueva.Id}", new { name = "helados" }), HttpStatusCode.Conflict, "Ya existe");
        (await c.PutAsJsonAsync($"/api/Category/{nueva.Id}", new { name = "BEBIDAS" })).EnsureSuccessStatusCode();
        (await c.DeleteAsync($"/api/Category/{nueva.Id}")).EnsureSuccessStatusCode();
    }
}
