using MiDeleite.AccessData.Data.Repository.IRepository;
using MiDeleite.Models;
using MiDeleite.Models.DTOs;

namespace mideleite_api.Custom
{
    /// <summary>
    /// Comandos de consola para administrar el acceso sin pasar por la API:
    ///   reset-password (usuario)
    ///   create-admin (identificación) (usuario)
    /// La contraseña se pide por consola para que no quede en el historial.
    /// </summary>
    public static class ComandosUsuario
    {
        public static bool EsComando(string[] args) =>
            args.Length > 0 && args[0] is ("reset-password" or "create-admin");

        public static int Ejecutar(string[] args, IServiceProvider services)
        {
            using var scope = services.CreateScope();
            var contenedor = scope.ServiceProvider.GetRequiredService<IContenedorTrabajo>();
            var utilidades = scope.ServiceProvider.GetRequiredService<Utilidades>();

            var crear = args[0] == "create-admin";
            if (args.Length != (crear ? 3 : 2))
                return Error("Uso: reset-password <usuario> | create-admin <identificacion> <usuario>");

            var userName = args[^1];
            var user = contenedor.User.GetFirstOrDefaul(u => u.UserName == userName);

            if (!crear && user == null)
                return Error($"No existe el usuario '{userName}'.");
            if (crear && (user != null || contenedor.User.GetUserById(args[1]) != null))
                return Error("Ya existe un usuario con esa identificación o nombre.");
            if (crear && args[1].Length > UserSaveDTO.MaxId)
                return Error($"La identificación no puede exceder {UserSaveDTO.MaxId} caracteres.");

            Console.Write("Nueva contraseña: ");
            var password = LeerPassword();
            if (string.IsNullOrWhiteSpace(password) || password.Length < UserSaveDTO.MinPassword)
                return Error($"La contraseña debe tener al menos {UserSaveDTO.MinPassword} caracteres.");

            if (user == null)
            {
                user = new User { Id = args[1], UserName = userName, Name = userName, Role = Roles.Admin, Status = 1 };
                contenedor.User.Add(user);
            }
            user.Password = utilidades.HashPassword(user, password);

            contenedor.Save();
            Console.WriteLine("Listo.");
            return 0;
        }

        private static int Error(string mensaje)
        {
            Console.Error.WriteLine(mensaje);
            return 1;
        }

        private static string LeerPassword()
        {
            if (Console.IsInputRedirected)
                return Console.ReadLine() ?? "";

            var texto = "";
            while (true)
            {
                var tecla = Console.ReadKey(intercept: true);
                if (tecla.Key == ConsoleKey.Enter) break;
                if (tecla.Key == ConsoleKey.Backspace)
                {
                    if (texto.Length > 0) texto = texto[..^1];
                }
                else if (!char.IsControl(tecla.KeyChar))
                {
                    texto += tecla.KeyChar;
                }
            }
            Console.WriteLine();
            return texto;
        }
    }
}
