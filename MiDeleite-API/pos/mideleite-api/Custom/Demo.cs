using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using MiDeleite.Models;
using MySqlConnector;

namespace mideleite_api.Custom
{
    /// <summary>
    /// Modo demostración (Demo:Activo): datos ficticios que se borran y se vuelven a
    /// crear al arrancar y cada HorasReinicio. Las claves son públicas a propósito.
    /// </summary>
    public static class Demo
    {
        public const int HorasReinicio = 6;
        public const string Admin = "admin";
        public const string Cajero = "cajero";
        public const string Clave = "demo-1234";

        public static bool Activo(IConfiguration configuracion) => configuracion.GetValue<bool>("Demo:Activo");

        /// <summary>
        /// La misma conexión, pero siempre a una base terminada en _demo: así el
        /// reinicio no puede borrar una base con datos reales.
        /// </summary>
        public static string Conexion(string conexion)
        {
            var partes = new MySqlConnectionStringBuilder(conexion);
            var nombre = partes.Database == "" ? "mideleite" : partes.Database;
            partes.Database = nombre.EndsWith("_demo") ? nombre : nombre + "_demo";
            return partes.ConnectionString;
        }
    }

    /// <summary>Rechaza la petición en el modo demostración.</summary>
    [AttributeUsage(AttributeTargets.Method)]
    public class NoEnDemoAttribute : Attribute, IResourceFilter
    {
        public void OnResourceExecuting(ResourceExecutingContext context)
        {
            if (!Demo.Activo(context.HttpContext.RequestServices.GetRequiredService<IConfiguration>())) return;
            context.Result = new ObjectResult(new Response<object?>(false, "Esto no se puede cambiar en la demostración.", null))
            {
                StatusCode = StatusCodes.Status403Forbidden
            };
        }

        public void OnResourceExecuted(ResourceExecutedContext context) { }
    }
}
