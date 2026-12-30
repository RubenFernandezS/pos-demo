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
- No hay migraciones: el esquema es `db.sql` (volcado de MySQL 8) y `data.sql` trae datos de ejemplo sin usuarios. Un cambio de modelo exige cambiar también el esquema SQL.

## Arquitectura

**API** (`MiDeleite-API/pos`), tres proyectos más pruebas: `mideleite-api` (controladores, `Program.cs`) → `MiDeleite.AccessData` (EF Core + Pomelo) → `MiDeleite.Models` (entidades y DTO).

- Los controladores usan `IContenedorTrabajo` (unidad de trabajo): un repositorio por entidad y un único `Save()`. Una entidad nueva requiere `DbSet` en `ApplicationDbContext`, repositorio con su interfaz y propiedad en `ContenedorTrabajo` y su interfaz.
- Salvo en usuarios, los controladores reciben y devuelven las entidades EF directamente. Para usuarios se usan `UserSaveDTO` (entrada) y `UserInfoDTO` (salida, sin contraseña).
- Varios endpoints envuelven la respuesta en `Response<T>` (`success`, `message`, `data`) y devuelven errores con HTTP 200 y `success: false`. `UsersController` y el login ya usan códigos HTTP reales; es el estilo a seguir.
- `Status` 1 = activo, 0 = inactivo o anulado, en casi todas las tablas.

**Acceso:** los roles son `admin` y `user` (cajero), en `Custom/Roles.cs`. El JWT lleva el rol y `OnTokenValidated` (`Program.cs`) comprueba en la base, en cada petición, que el usuario siga activo y con el mismo rol. Lo reservado al administrador lleva `[Authorize(Roles = Roles.Admin)]` en la API; `AuthGuard` (`data.roles`) y los botones ocultos en la App son solo presentación. Hoy un cajero puede editar y desactivar clientes. `JwtInterceptor` cierra la sesión ante un 401; la sesión se guarda en `sessionStorage`.

**Pruebas:** `ApiFactory` levanta la API completa con EF InMemory, sin MySQL ni secretos. InMemory no aplica claves foráneas ni transacciones reales, así que lo que dependa de ellas debe probarse contra un MySQL local.

**App** (Angular 16, NgModules, Bootstrap 5): un componente por pantalla en `src/app/component` y un servicio HTTP por recurso en `src/app/services`.

**Flujo de venta y caja (la lógica está en el navegador):** `pos.component.ts` calcula totales y pagos, envía la factura (`POST /Bills`) y después una petición por línea (`POST /Concepts`). La caja abierta solo existe en `localStorage` (`cajaInfo`, en `cierrecaja.service.ts`); el cierre se calcula en el navegador y se envía a `POST /CierreCaja`. El cliente 1 es "Sin Cliente", usado por defecto en las ventas.

## Problemas conocidos

La fase 1 (acceso seguro) está terminada. No tomar estos comportamientos como intencionales ni copiarlos.

Fase 2, ventas y caja:
- La venta no es atómica, y `POST /Bills` devuelve la última factura de la tabla en vez de la recién creada.
- El servidor confía en los precios y totales del navegador; `Stock` nunca cambia al vender ni al anular.
- Las facturas anuladas suman en cierres y reportes. No se guarda qué cajero vendió.
- `CierreCajaController` convierte horas con "Central Standard Time" menos 1 hora, incorrecto de noviembre a marzo; lo correcto es `America/Costa_Rica`. Los reportes filtran fechas en UTC.
- `Concept` y `CierresCaja` guardan importes en `double`; deben ser `decimal`.

Fase 3, errores y rendimiento:
- `Repository.Remove(int id)` no borra nada aunque la API responda éxito.
- `db.sql` usa `ON DELETE CASCADE`: borrar una categoría, un cliente o un producto arrastra facturas o líneas.
- `conceptBill/{id}` lee la tabla `concept` completa y los reportes hacen peticiones por cada factura.
- Las plantillas de tiquete insertan nombres sin escapar en el HTML.

Fase 4: mejoras de interfaz y funciones nuevas.

## Cuidado con

- `mideleite-api/packages/` y `MiDeleite.AccessData/obj/` (salvo `obj/Debug`) contienen archivos generados que están en Git: excluirlos de las búsquedas y no incluir en commits los cambios que produzca compilar. Para compilar sin tocarlos, usar `--artifacts-path <carpeta temporal>`.
