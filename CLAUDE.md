# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

POS de MiDeleite (Costa Rica). Proyecto personal de portafolio, sin uso en producción: se desarrolla directamente contra la base MySQL local del usuario. El usuario trabaja en español: responder, comentar y escribir commits en español. Se trabaja en `dev`; `master` recibe lo ya probado.

## Comandos

API, desde `MiDeleite-API/pos/mideleite-api`:

```
dotnet run --launch-profile https          # https://localhost:7203, la URL que usa la App en desarrollo
dotnet run -- reset-password <usuario>     # pide la contraseña por consola
dotnet run -- create-admin <identificación> <usuario>
```

`dotnet run` sin perfil solo escucha en `http://localhost:5282` y la App no conecta. Swagger existe solo en Development.

Pruebas de la API, desde `MiDeleite-API/pos`:

```
dotnet test MiDeleite.Tests
dotnet test MiDeleite.Tests --filter "FullyQualifiedName~Cajero_puede_vender"
```

App, desde `MiDeleite-App/mideleite_app`:

```
npm start                                                       # http://localhost:4200
npx ng build --configuration production --base-href /pos/       # publicación
```

No hay linter. `ng test` solo tiene el spec de plantilla de Angular, que está desactualizado: no sirve como verificación.

## Configuración

- La API no arranca sin `ConnectionStrings:DefaultConnection` y `Jwt:Key` (32 bytes o más). En desarrollo están en user-secrets; en el servidor, en las variables `ConnectionStrings__DefaultConnection` y `Jwt__Key`. Nunca van en `appsettings*.json`.
- Los orígenes CORS están en `Cors:AllowedOrigins` de `appsettings.<Entorno>.json`.
- La URL de la API para la App está en `src/environments/`. Producción: `https://ferseg.cloud/pos-api/api`.
- El esquema se maneja con migraciones de EF Core en `MiDeleite.AccessData/Migrations`. Desde `mideleite-api/` (antes, `dotnet tool restore`):
  - `dotnet ef migrations add <Nombre> --project ../MiDeleite.AccessData`
  - `dotnet ef database update --project ../MiDeleite.AccessData`
- `data.sql` trae datos de ejemplo sin usuarios. `baseline-migraciones.sql` adapta una base creada antes de las migraciones.

## Arquitectura

**API** (`MiDeleite-API/pos`), tres proyectos más pruebas: `mideleite-api` (controladores, `Program.cs`) → `MiDeleite.AccessData` (EF Core + Pomelo) → `MiDeleite.Models` (entidades y DTO).

- Las ventas y la caja se modifican solo desde `mideleite-api/Servicios` (`VentasService`, `CajaService`), que usan `ApplicationDbContext` directamente. Rechazan con `ReglaNegocioException`, que un filtro convierte en 400/404/409 con `message` para mostrar al usuario.
- `ConsultasService` hace los listados por páginas (`PaginaDTO<T>`, máximo 100 por página) y los reportes. Recibe días de Costa Rica y los convierte a UTC. Los nombres para mostrar (`Bill.Cliente`, `Concept.Producto`...) son propiedades `[NotMapped]` que llena este servicio.
- `ProductosService` guarda los productos. `Stock` solo cambia si el usuario lo modificó en el formulario (`StockAnterior` es el valor que veía); si las ventas lo cambiaron mientras tanto, responde 409. `StockMinimo` (5 por defecto) define las existencias bajas: `GET /Products/listado?bajas=true`, y el contador del menú que ve el administrador (`ProductService.existenciasBajas`).
- El resto de controladores usa `IContenedorTrabajo` (unidad de trabajo): un repositorio por entidad y un único `Save()`. Una entidad nueva requiere `DbSet` en `ApplicationDbContext`, repositorio con su interfaz y propiedad en `ContenedorTrabajo` y su interfaz.
- La entrada se recibe en DTO con validación (`ProductoSaveDTO`, `ClienteSaveDTO`, `UserSaveDTO`...). La salida son las entidades EF, salvo en usuarios (`UserInfoDTO`, sin contraseña).
- Los errores usan el código HTTP real con `{ success: false, message }`, incluidos los de validación. En la App, `mensajeError` (`utils/http.ts`) obtiene el texto para mostrar. Algunos endpoints envuelven también el éxito en `Response<T>`.
- `Status` 1 = activo, 0 = inactivo o anulado, en casi todas las tablas.

**Acceso:** los roles son `admin` y `user` (cajero), en `Custom/Roles.cs`. El JWT lleva el rol y `OnTokenValidated` (`Program.cs`) comprueba en la base, en cada petición, que el usuario siga activo y con el mismo rol. Lo reservado al administrador lleva `[Authorize(Roles = Roles.Admin)]` en la API; `AuthGuard` (`data.roles`) y los botones ocultos en la App son solo presentación. Hoy un cajero puede editar y desactivar clientes. `JwtInterceptor` cierra la sesión ante un 401; la sesión se guarda en `sessionStorage`.

**Modo demostración** (`Demo:Activo`, apagado por defecto; en local, `dotnet run --launch-profile demo`): `Custom/Demo.cs` cambia la conexión a una base terminada en `_demo` y `DemoReinicio` la migra, la borra y la vuelve a llenar al arrancar y cada 6 horas. No quitar ese sufijo: es lo que protege la base real. `[NoEnDemo]` bloquea usuarios, logo y datos del negocio; ponerlo en todo endpoint nuevo que afecte el acceso o lo que se ve sin sesión. Una tabla nueva debe agregarse al borrado de `Reiniciar`. La App lo sabe por `GET /Demo` (`DemoService`).

**Publicación** (`https://ferseg.cloud/pos/`, solo la demostración): `bash despliegue/empaquetar.sh <carpeta>` genera los paquetes; el usuario los copia a `/root/pos` y ejecuta ahí `instalar.sh`, que también actualiza. La API va en `/opt/pos-api`, fuera de `/var/www`: dentro, nginx publicaría su configuración. Las capturas de `docs/capturas` salen de la demostración; no usar datos reales.

**Versiones:** .NET 10 con EF Core 9, porque Pomelo no tiene versión para EF Core 10: no subir los paquetes `Microsoft.EntityFrameworkCore.*` ni `dotnet-ef` a la 10 sin cambiar de proveedor. En consultas EF, usar `Contains` sobre `List<T>`, no sobre arreglos (C# 14 los resuelve de otra forma y EF 9 puede fallar).

**Pruebas:** `ApiFactory` levanta la API completa con EF InMemory, sin MySQL ni secretos. InMemory no aplica claves foráneas ni transacciones reales, así que lo que dependa de ellas debe probarse contra un MySQL local.

**App** (Angular 21, NgModules con zone.js, Bootstrap 5; Angular 22 exige Node 24.15 o posterior): un componente por pantalla en `src/app/component` y un servicio HTTP por recurso en `src/app/services`.
- No usar `alert`, `confirm` ni `prompt`: `AvisosService` muestra avisos (los de error quedan hasta cerrarlos) y `DialogoService` pide confirmación o un texto; ambos se dibujan en `app.component.html`.
- Los tiquetes se imprimen con `imprimirHtml` (`utils/imprimir.ts`). El encabezado y el pie salen de `utils/tiquete.ts` con los datos del negocio (`GET /Negocio`, una sola fila, editable por el administrador en `/negocio`), que se piden al imprimir. No escribir datos reales del negocio en el código.
- El logo del menú y de la entrada es `<app-logo>` (`LogoService`). Se guarda en `Negocio.Logo` y se sirve sin sesión en `GET /Negocio/logo`; con 404 se usa el de `assets`. La App lo reduce a 320 px y lo envía como PNG; la API comprueba el tipo por el contenido y no acepta SVG.
- `src/styles.css` tiene los estilos comunes de todas las pantallas: `pagina`, `pagina-cabecera`, `filtros`, `panel`, `tabla` (con `numero`, `secundaria` = se oculta en tableta vertical, `acciones-celda`), `etiqueta`, `accion`, `totales`. Reutilizarlos antes de crear CSS por componente; solo el punto de venta, la entrada y las piezas sueltas tienen CSS propio.
- Los colores están como variables en `src/styles.css`, tomados del logo. La letra es Baloo 2, instalada por npm; otra fuente debe incluir el símbolo ₡.
- El punto de venta debe verse sin desplazar la página en computadora y tableta (horizontal y vertical); por debajo de 700 px la cuenta va debajo de los productos. Cada categoría usa uno de 6 colores (`claseSabor`, `utils/sabor.ts`) según su orden, el mismo en el punto de venta, Productos y Categorías.

**Flujo de venta y caja:**
- `POST /Bills` recibe productos, cantidades y pagos (`VentaDTO`). El servidor pone precios y total, exige que los pagos sumen el total, descuenta `Stock` y guarda todo en una transacción. `ClaveVenta` identifica el cobro: repetirlo devuelve la misma factura.
- Cada usuario tiene como máximo una caja abierta (`CierresCaja` con `HoraCierre` nula; lo garantiza el índice único de `AbiertaPor`) y no se vende sin ella. `Version` cambia con cada venta o anulación, y el cierre se rechaza si no coincide con el resumen que vio el usuario.
- Cerrar la caja propia exige `EfectivoContado`; al cerrar la de otro es opcional. La diferencia (contado − ventas en efectivo − apertura) no se guarda: se calcula al mostrarla.
- El administrador puede cerrar la caja de otro usuario (`POST /CierreCaja/{id}/cerrar`, en Reportes > Cierres); `IdUserCierre` guarda quién la cerró.
- Las referencias de tarjeta y SINPE son texto de hasta 30 caracteres (la de SINPE tiene 25 dígitos), nulas si no se usó ese método.
- Anular exige motivo y devuelve inventario; activar lo vuelve a descontar. Las facturas sin `IdCaja` son anteriores a este flujo y no mueven inventario. Un cierre ya hecho no se recalcula.
- `Reintentos.Ejecutar` repite la operación ante conflictos. Guardar siempre en el orden caja → productos → factura: otro orden produce bloqueos mutuos en MySQL que las pruebas en memoria no detectan.
- Las fechas se guardan en UTC. En la App, los días de los filtros salen de `src/app/utils/fecha.ts` (hora de Costa Rica), no de `toISOString()`.
- El cliente 1 es "Sin Cliente", usado por defecto en las ventas: no se puede desactivar ni borrar.
- Los tiquetes son plantillas HTML: todo texto escrito por usuarios pasa por `escaparHtml` (`utils/html.ts`).

## Problemas conocidos

Las fases 1 (acceso seguro), 2 (ventas y caja), 3 (errores y rendimiento) y 4 (interfaz, categorías, efectivo contado y existencias bajas) están terminadas. No tomar estos comportamientos como intencionales ni copiarlos.

- El punto de venta carga todos los productos y clientes.
