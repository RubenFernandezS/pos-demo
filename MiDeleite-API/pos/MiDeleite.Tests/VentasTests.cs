using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Xunit;

namespace MiDeleite.Tests;

public class VentasTests : IDisposable
{
    private readonly ApiFactory _api = new();

    public VentasTests() => _api.Sembrar();

    public void Dispose() => _api.Dispose();

    private static object Linea(int idProduct, int quantity) => new { idProduct, quantity };

    private static object Venta(decimal efectivo, params object[] lineas) => Venta(Guid.NewGuid(), efectivo, lineas);

    private static object Venta(Guid clave, decimal efectivo, params object[] lineas) =>
        new { claveVenta = clave, idClient = 1, montoEfectivo = efectivo, lineas };

    private async Task<HttpClient> ConCaja(string usuario, decimal apertura = 0)
    {
        var c = await _api.Como(usuario);
        (await c.PostAsJsonAsync("/api/CierreCaja/abrir", new { montoApertura = apertura })).EnsureSuccessStatusCode();
        return c;
    }

    private static async Task<JsonElement> Json(HttpResponseMessage r)
    {
        Assert.True(r.IsSuccessStatusCode, await r.Content.ReadAsStringAsync());
        return await r.Content.ReadFromJsonAsync<JsonElement>();
    }

    private static async Task Rechazada(HttpResponseMessage r, HttpStatusCode codigo, string mensaje)
    {
        Assert.Equal(codigo, r.StatusCode);
        var json = await r.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Contains(mensaje, json.GetProperty("message").GetString());
    }

    private int Stock(int id) => _api.Db(db => db.Product.Single(p => p.Id == id).Stock);

    private int Facturas() => _api.Db(db => db.Bill.Count());

    private static Task<HttpResponseMessage> Vender(HttpClient c, object venta) => c.PostAsJsonAsync("/api/Bills", venta);

    private static Task<HttpResponseMessage> Anular(HttpClient c, int id, string? motivo = "error") =>
        c.PutAsJsonAsync($"/api/Bills/{id}/anular", new { motivo });

    private static async Task<HttpResponseMessage> Cerrar(HttpClient c)
    {
        var actual = await c.GetFromJsonAsync<JsonElement>("/api/CierreCaja/actual");
        return await c.PostAsJsonAsync("/api/CierreCaja/cerrar", new { version = actual.GetProperty("version").GetInt32(), efectivoContado = 5600.10m });
    }

    [Fact]
    public async Task Venta_completa_usa_precios_del_servidor_y_descuenta()
    {
        var c = await ConCaja("cajero");
        // El precio y el total que mande el navegador se ignoran
        var bill = await Json(await Vender(c, new
        {
            claveVenta = Guid.NewGuid(), idClient = 1, total = 1, montoEfectivo = 2200.20m,
            lineas = new object[] { new { idProduct = 1, quantity = 1, price = 1 }, Linea(2, 1), Linea(1, 1) }
        }));

        Assert.Equal(2200.20m, bill.GetProperty("total").GetDecimal());
        Assert.Equal("2", bill.GetProperty("idUser").GetString());
        Assert.Equal(2, bill.GetProperty("concepts").GetArrayLength());
        Assert.Equal(3, Stock(1));
        Assert.Equal(4, Stock(2));
        var listado = await c.GetFromJsonAsync<JsonElement>("/api/Bills");
        Assert.Contains(listado.GetProperty("items").EnumerateArray(), b => b.GetProperty("cajero").GetString() == "cajero");
    }

    [Fact]
    public async Task Venta_rechazada_no_deja_nada_a_medias()
    {
        var c = await ConCaja("cajero");
        await Rechazada(await Vender(c, Venta(500.10m + 7200, Linea(1, 1), Linea(2, 6))),
            HttpStatusCode.Conflict, "quedan 5");
        Assert.Equal(1, Facturas());
        Assert.Equal(5, Stock(1));
    }

    [Theory]
    [InlineData(2, 0, 0, HttpStatusCode.BadRequest)]
    [InlineData(2, -1, -1200, HttpStatusCode.BadRequest)]
    [InlineData(2, 1, 1000, HttpStatusCode.Conflict)] // pago menor al total
    [InlineData(3, 1, 100, HttpStatusCode.Conflict)] // producto inactivo
    [InlineData(99, 1, 100, HttpStatusCode.Conflict)]
    public async Task Venta_invalida(int producto, int cantidad, int pago, HttpStatusCode codigo)
    {
        var c = await ConCaja("cajero");
        Assert.Equal(codigo, (await Vender(c, Venta(pago, Linea(producto, cantidad)))).StatusCode);
        Assert.Equal(1, Facturas());
    }

    [Fact]
    public async Task No_se_vende_sin_caja_ni_sin_referencia()
    {
        var sinCaja = await _api.Como("cajero");
        await Rechazada(await Vender(sinCaja, Venta(1200, Linea(2, 1))), HttpStatusCode.Conflict, "abrir la caja");

        var c = await ConCaja("jefe");
        await Rechazada(await Vender(c, new
        {
            claveVenta = Guid.NewGuid(), idClient = 1, montoSinpe = 1200, lineas = new[] { Linea(2, 1) }
        }), HttpStatusCode.BadRequest, "Sinpe");
    }

    [Fact]
    public async Task Las_referencias_se_guardan_completas()
    {
        var c = await ConCaja("cajero");
        object Dividida(string tarjeta, string sinpe) => new
        {
            claveVenta = Guid.NewGuid(), idClient = 1, montoTarjeta = 200, montoSinpe = 1000,
            noReferenciaTarjeta = tarjeta, noReferenciaSinpe = sinpe, lineas = new[] { Linea(2, 1) }
        };
        const string sinpe = "2026123015283010123456789"; // 25 dígitos

        var bill = await Json(await Vender(c, Dividida(" 00A7-91 ", sinpe)));
        Assert.Equal("00A7-91", bill.GetProperty("noReferenciaTarjeta").GetString());
        Assert.Equal(sinpe, bill.GetProperty("noReferenciaSinpe").GetString());

        await Rechazada(await Vender(c, Dividida(" ", sinpe)), HttpStatusCode.BadRequest, "Falta el número de referencia de la tarjeta");
        await Rechazada(await Vender(c, Dividida("1", new string('9', 31))), HttpStatusCode.BadRequest, "exceder 30");

        // Sin ese método de pago, la referencia no se guarda
        var efectivo = await Json(await Vender(c, new
        {
            claveVenta = Guid.NewGuid(), idClient = 1, montoEfectivo = 1200, noReferenciaSinpe = sinpe, lineas = new[] { Linea(2, 1) }
        }));
        Assert.Equal(JsonValueKind.Null, efectivo.GetProperty("noReferenciaSinpe").ValueKind);
    }

    [Fact]
    public async Task Repetir_el_mismo_cobro_no_duplica()
    {
        var c = await ConCaja("cajero");
        var venta = Venta(Guid.NewGuid(), 1200, Linea(2, 1));
        var primera = await Json(await Vender(c, venta));
        var segunda = await Json(await Vender(c, venta));
        Assert.Equal(primera.GetProperty("id").GetInt32(), segunda.GetProperty("id").GetInt32());
        Assert.Equal(4, Stock(2));
        Assert.Equal(2, Facturas());
    }

    [Fact]
    public async Task Anular_exige_motivo_devuelve_inventario_y_solo_una_vez()
    {
        var c = await ConCaja("jefe");
        var id = (await Json(await Vender(c, Venta(2400, Linea(2, 2))))).GetProperty("id").GetInt32();
        Assert.Equal(3, Stock(2));

        await Rechazada(await Anular(c, id, " "), HttpStatusCode.BadRequest, "motivo");
        await Json(await Anular(c, id));
        Assert.Equal(5, Stock(2));
        await Rechazada(await Anular(c, id), HttpStatusCode.Conflict, "ya está anulada");
        Assert.Equal(5, Stock(2));

        await Json(await c.PutAsync($"/api/Bills/{id}/activar", null));
        Assert.Equal(3, Stock(2));
    }

    [Fact]
    public async Task Anular_factura_antigua_no_inventa_inventario()
    {
        var admin = await _api.Como("jefe");
        await Json(await Anular(admin, 1));
        Assert.Equal(5, Stock(2));
        await Rechazada(await Anular(admin, 999), HttpStatusCode.NotFound, "no existe");
    }

    [Fact]
    public async Task Cierre_suma_pagos_mixtos_sin_anuladas_ni_otras_cajas()
    {
        var jefe = await ConCaja("jefe", 5000);
        var cajero = await ConCaja("cajero");
        await Json(await Vender(cajero, Venta(500.10m, Linea(1, 1))));

        await Json(await Vender(jefe, new
        {
            claveVenta = Guid.NewGuid(), idClient = 1, montoEfectivo = 200, montoTarjeta = 400, montoSinpe = 600,
            noReferenciaTarjeta = "11", noReferenciaSinpe = "22", lineas = new[] { Linea(2, 1) }
        }));
        await Json(await Vender(jefe, Venta(500.10m, Linea(1, 1))));
        var anulada = await Json(await Vender(jefe, Venta(1200, Linea(2, 1))));
        await Json(await Anular(jefe, anulada.GetProperty("id").GetInt32()));

        var cierre = await Json(await Cerrar(jefe));
        Assert.Equal(1700.10m, cierre.GetProperty("total").GetDecimal());
        Assert.Equal(700.10m, cierre.GetProperty("montoEfectivo").GetDecimal());
        Assert.Equal(400, cierre.GetProperty("montoTarjeta").GetDecimal());
        Assert.Equal(600, cierre.GetProperty("montoSinpe").GetDecimal());
        Assert.Equal(5000, cierre.GetProperty("montoApertura").GetDecimal());
        Assert.Equal(5600.10m, cierre.GetProperty("efectivoContado").GetDecimal()); // Faltan 100
        Assert.Equal(2, cierre.GetProperty("totalTiquetes").GetInt32());

        // Solo aparece el turno cerrado; el del cajero sigue abierto
        var cierres = await jefe.GetFromJsonAsync<JsonElement>("/api/CierreCaja");
        Assert.Equal("jefe", Assert.Single(cierres.GetProperty("items").EnumerateArray()).GetProperty("cajero").GetString());
        Assert.Equal(HttpStatusCode.NoContent, (await jefe.GetAsync("/api/CierreCaja/actual")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await cajero.GetAsync("/api/CierreCaja/actual")).StatusCode);
    }

    [Fact]
    public async Task No_se_cierra_con_un_resumen_viejo_ni_se_abre_dos_veces()
    {
        var c = await ConCaja("cajero");
        await Rechazada(await c.PostAsJsonAsync("/api/CierreCaja/abrir", new { montoApertura = 0 }),
            HttpStatusCode.Conflict, "Ya tiene");

        await Json(await Vender(c, Venta(1200, Linea(2, 1))));
        await Rechazada(await c.PostAsJsonAsync("/api/CierreCaja/cerrar", new { version = 0, efectivoContado = 0 }),
            HttpStatusCode.Conflict, "cambiaron");
        await Json(await Cerrar(c));

        // Un turno nuevo empieza en cero
        await Json(await c.PostAsJsonAsync("/api/CierreCaja/abrir", new { montoApertura = 100 }));
        var nueva = await c.GetFromJsonAsync<JsonElement>("/api/CierreCaja/actual");
        Assert.Equal(0, nueva.GetProperty("total").GetDecimal());
    }

    [Fact]
    public async Task Cerrar_la_propia_caja_exige_el_efectivo_contado()
    {
        var c = await ConCaja("cajero");
        await Rechazada(await c.PostAsJsonAsync("/api/CierreCaja/cerrar", new { version = 0 }), HttpStatusCode.BadRequest, "efectivo contado");
        await Rechazada(await c.PostAsJsonAsync("/api/CierreCaja/cerrar", new { version = 0, efectivoContado = -1 }),
            HttpStatusCode.BadRequest, "no es válido");
        Assert.Equal(HttpStatusCode.OK, (await c.GetAsync("/api/CierreCaja/actual")).StatusCode);
    }

    [Theory]
    [InlineData("PUT", "/api/Bills/1")]
    [InlineData("DELETE", "/api/Bills/1")]
    [InlineData("POST", "/api/Concepts")]
    [InlineData("POST", "/api/CierreCaja")]
    public async Task Ya_no_se_puede_modificar_ventas_por_fuera(string metodo, string ruta)
    {
        var admin = await _api.Como("jefe");
        var r = await admin.SendAsync(new(new HttpMethod(metodo), ruta) { Content = JsonContent.Create(new { }) });
        Assert.Contains(r.StatusCode, new[] { HttpStatusCode.NotFound, HttpStatusCode.MethodNotAllowed });
    }
}
