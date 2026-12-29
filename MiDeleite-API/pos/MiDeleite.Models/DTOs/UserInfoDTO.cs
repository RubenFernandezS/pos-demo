namespace MiDeleite.Models.DTOs
{
    /// <summary>Usuario tal como lo devuelve la API: nunca incluye la contraseña.</summary>
    public class UserInfoDTO
    {
        public string Id { get; set; } = "";
        public string UserName { get; set; } = "";
        public string Name { get; set; } = "";
        public string Role { get; set; } = "";
        public int Status { get; set; }

        public static UserInfoDTO From(User user) => new()
        {
            Id = user.Id,
            UserName = user.UserName,
            Name = user.Name,
            Role = user.Role,
            Status = user.Status
        };
    }
}
