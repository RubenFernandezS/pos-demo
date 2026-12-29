using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace MiDeleite.Models
{
    public class Response<T>
    {
        public bool Success { get; set; }
        public string Message { get; set; }
        public T Data { get; set; }

        // Constructor para respuesta exitosa
        public Response(T data)
        {
            Success = true;
            Message = "Operación realizada con éxito";
            Data = data;
        }

        // Constructor para respuesta con error
        public Response(string errorMessage)
        {
            Success = false;
            Message = errorMessage;
            Data = default(T);
        }

        // Constructor completo
        public Response(bool success, string message, T data)
        {
            Success = success;
            Message = message;
            Data = data;
        }
    }
}
