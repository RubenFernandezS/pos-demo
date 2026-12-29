using System;

namespace MiDeleite.Models
{
    public class Client
    {
        public int Id { get; set; }
        public string Name { get; set; }
        public string Cedula { get; set; } //Cédula jurídica
        public string PhoneNumber { get; set; }
        public string Type { get; set; } //Si es Fisico o Juridico
        public string Email { get; set; }
        public string Address { get; set; }
        public int Status { get; set; } = 1; // 1 = activo 0 = inactivo
    }
}