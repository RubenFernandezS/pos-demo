using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using MiDeleite.Models;

namespace mideleite_api.Servicios
{
    /// <summary>Petición que incumple una regla. El mensaje se muestra al usuario.</summary>
    public class ReglaNegocioException(int codigo, string mensaje) : Exception(mensaje)
    {
        public int Codigo { get; } = codigo;

        public static ReglaNegocioException Invalida(string mensaje) => new(StatusCodes.Status400BadRequest, mensaje);
        public static ReglaNegocioException NoExiste(string mensaje) => new(StatusCodes.Status404NotFound, mensaje);
        public static ReglaNegocioException Conflicto(string mensaje) => new(StatusCodes.Status409Conflict, mensaje);
    }

    public class ReglaNegocioFilter : IExceptionFilter
    {
        public void OnException(ExceptionContext context)
        {
            if (context.Exception is not ReglaNegocioException ex) return;
            context.Result = new ObjectResult(new Response<object?>(false, ex.Message, null)) { StatusCode = ex.Codigo };
            context.ExceptionHandled = true;
        }
    }
}
