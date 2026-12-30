using Microsoft.EntityFrameworkCore;
using MiDeleite.AccessData.Data;
using MiDeleite.AccessData.Data.Repository;
using MiDeleite.AccessData.Data.Repository.IRepository;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using Microsoft.AspNetCore.Mvc;
using MiDeleite.Models;
using mideleite_api.Custom;
using mideleite_api.Servicios;

var builder = WebApplication.CreateBuilder(args);

// Los secretos no están en el repositorio: ver README.
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
if (string.IsNullOrWhiteSpace(connectionString))
    throw new InvalidOperationException("Falta configurar ConnectionStrings:DefaultConnection (ver README).");

var demo = Demo.Activo(builder.Configuration);
if (demo) connectionString = Demo.Conexion(connectionString);

var jwtKey = builder.Configuration["Jwt:Key"];
if (string.IsNullOrWhiteSpace(jwtKey) || Encoding.UTF8.GetByteCount(jwtKey) < 32)
    throw new InvalidOperationException("Falta configurar Jwt:Key con al menos 32 caracteres (ver README).");

//MySQL
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseMySql(
        connectionString,
        new MySqlServerVersion(new Version(8, 0, 35)) // <--- versión de MySQL
    ));

// Cors.
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAngularApp", policy =>
    {
        policy.WithOrigins(allowedOrigins) // Origen de tu frontend
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

builder.Services.AddControllers(o => o.Filters.Add<ReglaNegocioFilter>())
    // Los datos no válidos responden con el mismo formato que los demás errores
    .ConfigureApiBehaviorOptions(o => o.InvalidModelStateResponseFactory = context =>
        new BadRequestObjectResult(new Response<object?>(false, string.Join(" ", context.ModelState.Values
            .SelectMany(v => v.Errors).Select(e => e.ErrorMessage).Where(m => m != "").Distinct()), null)));
// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddScoped<VentasService>();
builder.Services.AddScoped<CajaService>();
builder.Services.AddScoped<ProductosService>();
builder.Services.AddScoped<ConsultasService>();
if (demo) builder.Services.AddHostedService<DemoReinicio>();
builder.Services.AddScoped<IContenedorTrabajo, ContenedorTrabajo>();
builder.Services.AddScoped<IProductRepository, ProductRepository>();
builder.Services.AddScoped<IBillRepository, BillRepository>();
builder.Services.AddScoped<IClientRepository, ClientRepository>();
builder.Services.AddScoped<IConceptRepository, ConceptRepository>();
builder.Services.AddScoped<ICierreCajaRepository,  CierreCajaRepository>();

builder.Services.AddTransient<Func<IContenedorTrabajo>>(provider => () => provider.GetService<IContenedorTrabajo>()!);
builder.Services.AddTransient<Func<IProductRepository>>(provider => () => provider.GetService<IProductRepository>()!);
builder.Services.AddTransient<Func<IBillRepository>>(provider => () => provider.GetService<IBillRepository>()!);
builder.Services.AddTransient<Func<IClientRepository>>(provider => () => provider.GetService<IClientRepository>()!);
builder.Services.AddTransient<Func<IConceptRepository>>(provider => () => provider.GetService<IConceptRepository>()!);
builder.Services.AddTransient<Func<ICierreCajaRepository>>(provider => () => provider.GetService<ICierreCajaRepository>()!);

//Para JWT
builder.Services.AddSingleton<Utilidades>();

builder.Services.AddAuthentication(config =>
{
    config.DefaultAuthenticateScheme= JwtBearerDefaults.AuthenticationScheme;
    config.DefaultChallengeScheme= JwtBearerDefaults.AuthenticationScheme;
}).AddJwtBearer(config =>
{
    config.RequireHttpsMetadata = false;
    config.SaveToken = true;
    config.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        ValidateIssuer = false,
        ValidateAudience = false,
        ValidateLifetime = true,
        ClockSkew = TimeSpan.Zero,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey))
    };
    config.Events = new JwtBearerEvents
    {
        // Desactivar a un usuario o cambiarle el rol invalida sus sesiones abiertas
        OnTokenValidated = async context =>
        {
            var db = context.HttpContext.RequestServices.GetRequiredService<ApplicationDbContext>();
            var id = context.Principal?.FindFirstValue(ClaimTypes.NameIdentifier);
            var role = context.Principal?.FindFirstValue(ClaimTypes.Role);

            if (!await db.User.AnyAsync(u => u.Id == id && u.Status == 1 && u.Role == role))
                context.Fail("El usuario está inactivo o cambió de rol.");
        }
    };
});

var app = builder.Build();

if (ComandosUsuario.EsComando(args))
    return ComandosUsuario.Ejecutar(args, app.Services);

app.UseCors("AllowAngularApp");

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

//app.UseHttpsRedirection();

app.UseAuthentication();    
app.UseAuthorization();

app.MapControllers();

app.Run();
return 0;

public partial class Program { } // visible para las pruebas
