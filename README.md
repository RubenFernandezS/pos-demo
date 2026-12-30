# POS MiDeleite

Punto de venta web para una heladería o soda: ventas, caja, inventario, facturas y reportes.
Funciona en computadora y tableta.

**[Probar la demostración](https://ferseg.cloud/pos/)**: se entra con un botón, como administrador o como
cajero. Los datos son ficticios y se reinician cada 6 horas.

![Punto de venta con una cuenta abierta](docs/capturas/punto-de-venta.png)

## Qué hace

- **Ventas** en efectivo, tarjeta, SINPE o con el pago dividido, con cálculo del vuelto y tiquete para imprimir.
- **Caja por usuario:** apertura, cierre con el efectivo contado y diferencia. El administrador puede cerrar
  la caja de otro cajero.
- **Inventario** que baja al vender y vuelve al anular, con aviso de existencias bajas.
- **Facturas:** búsqueda, reimpresión y anulación con motivo.
- **Reportes** por día y por período, con exportación a Excel.
- **Administración** de productos, categorías, clientes, usuarios, logo y datos del negocio.

| Cobro | Reporte por período |
|---|---|
| ![Ventana de cobro](docs/capturas/cobro.png) | ![Reporte por período](docs/capturas/reportes.png) |
| **Productos** | **Cierres de caja** |
| ![Lista de productos](docs/capturas/productos.png) | ![Cierres de caja](docs/capturas/cierres.png) |

<details>
<summary>En tableta vertical</summary>

<img src="docs/capturas/tableta.png" alt="Punto de venta en tableta vertical" width="420">

</details>

## Tecnologías

| Parte | Con qué |
|---|---|
| App | Angular 21, Bootstrap 5 |
| API | ASP.NET Core 10, Entity Framework Core 9, JWT |
| Base de datos | MySQL 8 |
| Pruebas de la API | xUnit |
| Servidor | Ubuntu, nginx, systemd |

## Decisiones de diseño

- **El servidor decide el dinero.** La App envía productos, cantidades y pagos; la API pone los precios, calcula
  el total y guarda la venta, los pagos y el inventario en una sola transacción.
- **Un cobro no se duplica.** Cada uno lleva una clave única: si se repite por un doble clic o un corte de red,
  la API devuelve la misma factura.
- **Ventas simultáneas.** Si dos cajeros venden la última unidad, solo uno lo logra. El cierre de caja se rechaza
  si entró una venta después de mostrar el resumen.
- **Permisos en la API.** El rol y el estado del usuario se comprueban en la base en cada petición, no solo en
  los menús.
- **Demostración aislada.** Usa una base aparte, cuyo nombre siempre termina en `_demo`, y no permite cambiar
  usuarios, logo ni datos del negocio.

## Ejecutarlo en su computadora

Necesita .NET 10, Node.js 24 y MySQL 8, con un usuario que pueda crear bases.

```
cd MiDeleite-API/pos/mideleite-api
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "server=localhost;port=3306;database=mideleite;user=<usuario>;password=<contraseña>"
dotnet user-secrets set "Jwt:Key" "<texto aleatorio de 32 caracteres o más>"
dotnet dev-certs https --trust
dotnet run --launch-profile demo
```

En otra terminal:

```
cd MiDeleite-App/mideleite_app
npm ci
npm start
```

Abra `http://localhost:4200`. Con el perfil `demo` se crea la base `mideleite_demo` con datos ficticios.
Para usarlo con datos propios, vea el [README de la API](MiDeleite-API/pos/README.md).

Pruebas, desde `MiDeleite-API/pos`: `dotnet test MiDeleite.Tests`

## Publicarlo

`despliegue/` tiene los guiones que uso para la demostración:

1. `empaquetar.sh <carpeta>` genera los paquetes de la API y de la App.
2. Se copia esa carpeta al servidor y ahí se ejecuta `instalar.sh` como root. Sirve también para actualizar:
   respalda la versión anterior y la App no se cambia si la API nueva no arranca.

Están hechos para mi servidor: `nginx-pos.py` modifica un `ferseg.conf` que ya existe. Para otro servidor hay
que adaptar el dominio y las secciones de nginx.
