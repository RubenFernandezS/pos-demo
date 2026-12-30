# MiDeleite-API

API del punto de venta (ASP.NET Core 10, EF Core 9, MySQL 8).

## Secretos

No se guardan en el repositorio. La API no arranca si falta alguno:

| Clave | Contenido |
|---|---|
| `ConnectionStrings:DefaultConnection` | Conexión a MySQL |
| `Jwt:Key` | Clave que firma las sesiones, 32 caracteres o más |

**Desarrollo**, desde `mideleite-api/`:

```
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "<conexión>"
dotnet user-secrets set "Jwt:Key" "<clave aleatoria>"
```

**Servidor:** variables de entorno `ConnectionStrings__DefaultConnection` y `Jwt__Key`.

Los orígenes que pueden llamar a la API desde el navegador están en `Cors:AllowedOrigins`
(`appsettings.<Entorno>.json`).

## Base de datos

El esquema se crea y actualiza con migraciones, desde `mideleite-api/`:

```
dotnet tool restore
dotnet ef database update --project ../MiDeleite.AccessData
```

`data.sql` (raíz del repositorio) carga datos de ejemplo en una base nueva.
Si la base se creó con el antiguo `db.sql`, respáldala y ejecuta antes, una sola vez, `baseline-migraciones.sql`.

## Usuarios

No hay registro público. Los administradores gestionan usuarios desde la App.
Para el primer administrador, o si nadie puede entrar:

```
dotnet run -- create-admin <identificación> <usuario>
dotnet run -- reset-password <usuario>
```

En el servidor: `dotnet mideleite-api.dll reset-password <usuario>`. La contraseña se pide por consola.

Las contraseñas anteriores a este cambio (SHA-256) ya no son válidas y hay que restablecerlas.

## Demostración

Con `Demo:Activo` en `true` (en el servidor, `Demo__Activo=true`), la entrada ofrece un usuario
administrador y uno cajero sin pedir contraseña, con datos ficticios. En desarrollo:

```
dotnet run --launch-profile demo
```

Usa una base aparte, con el nombre de la configurada más `_demo`, y la crea si el usuario de MySQL
tiene permiso. **Esa base se borra y se vuelve a llenar** al arrancar y cada 6 horas. No se pueden
cambiar los usuarios, el logo ni los datos del negocio.

## Pruebas

```
dotnet test MiDeleite.Tests
```

Usan una base en memoria; no necesitan MySQL ni secretos.
