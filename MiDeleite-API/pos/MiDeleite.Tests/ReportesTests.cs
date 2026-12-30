using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using MiDeleite.Models;
using Xunit;

namespace MiDeleite.Tests;

public class ReportesTests : IDisposable
{
    private readonly ApiFactory _api = new();

    public ReportesTests() => _api.Sembrar();

    public void Dispose() => _api.Dispose();

    private void Factura(int id, string utc, decimal efectivo, decimal sinpe, int producto, int cantidad, int estado = 1) =>
        _api.Db(db =>
        {
            db.Bill.Add(new Bill
            {
                Id = id, IdClient = 1, IdUser = "2", Date = DateTimeOffset.Parse(utc), Status = estado,
                Total = efectivo + sinpe, MontoEfectivo = efectivo, MontoSinpe = sinpe,
                Concepts = [new Concept { IdProduct = producto, Quantity = cantidad }]
            });
            return db.SaveChanges();
        });

    [Theory]
    [InlineData("2026-01")]
    [InlineData("2026-07")]
    public async Task Reporte_suma_el_dia_de_Costa_Rica_sin_anuladas(string mes)
    {
        Factura(10, $"{mes}-10T05:59:59Z", 1, 0, 1, 1); // 23:59 del día 9
        Factura(11, $"{mes}-10T06:00:00Z", 100, 0, 1, 1); // 00:00 del día 10
        Factura(12, $"{mes}-11T00:01:00Z", 0, 200, 2, 3); // 18:01 del día 10
        Factura(13, $"{mes}-11T05:59:59Z", 400, 0, 1, 1); // 23:59 del día 10
        Factura(14, $"{mes}-10T18:00:00Z", 800, 0, 1, 9, 0); // anulada
        Factura(15, $"{mes}-11T06:00:00Z", 1600, 0, 1, 1); // día 11

        var c = await _api.Como("cajero");
        var r = await c.GetFromJsonAsync<JsonElement>($"/api/Reportes/ventas?desde={mes}-10&hasta={mes}-10");
        Assert.Equal(700, r.GetProperty("total").GetDecimal());
        Assert.Equal(500, r.GetProperty("efectivo").GetDecimal());
        Assert.Equal(200, r.GetProperty("sinpe").GetDecimal());
        Assert.Equal(["Pepsi:3", "Cono:2"], r.GetProperty("productos").EnumerateArray()
            .Select(p => $"{p.GetProperty("nombre")}:{p.GetProperty("cantidad")}"));

        // El listado sí incluye la anulada, con la más reciente primero
        var l = await c.GetFromJsonAsync<JsonElement>($"/api/Bills?desde={mes}-10&hasta={mes}-10&tamano=3");
        Assert.Equal(4, l.GetProperty("total").GetInt32());
        Assert.Equal([13, 12, 14], l.GetProperty("items").EnumerateArray().Select(b => b.GetProperty("id").GetInt32()));
        Assert.Equal("Sin Cliente", l.GetProperty("items")[0].GetProperty("cliente").GetString());

        var todas = await c.GetFromJsonAsync<JsonElement>($"/api/Bills/exportar?desde={mes}-10&hasta={mes}-10");
        Assert.Equal(4, todas.GetArrayLength());
    }

    [Fact]
    public async Task Periodo_vacio_o_no_valido()
    {
        var c = await _api.Como("cajero");
        var r = await c.GetFromJsonAsync<JsonElement>("/api/Reportes/ventas?desde=2030-01-01&hasta=2030-01-01");
        Assert.Equal(0, r.GetProperty("total").GetDecimal());
        Assert.Equal(0, r.GetProperty("productos").GetArrayLength());
        Assert.Equal(HttpStatusCode.BadRequest, (await c.GetAsync("/api/Reportes/ventas?desde=ayer")).StatusCode);
    }

    [Fact]
    public async Task Las_lineas_traen_el_nombre_del_producto()
    {
        var c = await _api.Como("cajero");
        var l = await c.GetFromJsonAsync<JsonElement>("/api/Concepts/conceptBill/1");
        Assert.Equal("Pepsi", Assert.Single(l.EnumerateArray()).GetProperty("producto").GetString());
    }

    [Fact]
    public async Task El_administrador_cierra_la_caja_de_un_usuario_desactivado()
    {
        var cajero = await _api.Como("cajero");
        (await cajero.PostAsJsonAsync("/api/CierreCaja/abrir", new { montoApertura = 100 })).EnsureSuccessStatusCode();
        (await cajero.PostAsJsonAsync("/api/Bills", new
        {
            claveVenta = Guid.NewGuid(), idClient = 1, montoEfectivo = 1200, lineas = new[] { new { idProduct = 2, quantity = 1 } }
        })).EnsureSuccessStatusCode();
        Assert.Equal(HttpStatusCode.Forbidden, (await cajero.GetAsync("/api/CierreCaja/abiertas")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await cajero.PostAsJsonAsync("/api/CierreCaja/1/cerrar", new { version = 1 })).StatusCode);

        var jefe = await _api.Como("jefe");
        (await jefe.PutAsJsonAsync("/api/Users/anular", new { id = "2", userName = "cajero", name = "cajero", role = "user", status = 1 }))
            .EnsureSuccessStatusCode();

        var abierta = Assert.Single((await jefe.GetFromJsonAsync<JsonElement>("/api/CierreCaja/abiertas")).EnumerateArray());
        Assert.Equal("cajero", abierta.GetProperty("cajero").GetString());
        Assert.Equal(1200, abierta.GetProperty("total").GetDecimal());

        var ruta = $"/api/CierreCaja/{abierta.GetProperty("id").GetInt32()}/cerrar";
        var version = abierta.GetProperty("version").GetInt32();
        Assert.Equal(HttpStatusCode.Conflict, (await jefe.PostAsJsonAsync(ruta, new { version = version - 1 })).StatusCode);
        (await jefe.PostAsJsonAsync(ruta, new { version })).EnsureSuccessStatusCode();
        Assert.Equal(HttpStatusCode.Conflict, (await jefe.PostAsJsonAsync(ruta, new { version })).StatusCode);

        var cierres = await jefe.GetFromJsonAsync<JsonElement>("/api/CierreCaja");
        var cierre = Assert.Single(cierres.GetProperty("items").EnumerateArray());
        Assert.Equal("cajero", cierre.GetProperty("cajero").GetString());
        Assert.Equal("jefe", cierre.GetProperty("cajeroCierre").GetString());
        Assert.Equal(1200, cierre.GetProperty("total").GetDecimal());
        Assert.Equal(JsonValueKind.Null, cierre.GetProperty("efectivoContado").ValueKind); // No lo contó
    }
}
