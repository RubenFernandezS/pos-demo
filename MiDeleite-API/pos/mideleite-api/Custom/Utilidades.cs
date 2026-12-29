using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using MiDeleite.Models;

namespace mideleite_api.Custom
{
    public class Utilidades
    {
        private readonly IConfiguration _configuration;
        private readonly PasswordHasher<User> _hasher = new();

        public Utilidades(IConfiguration configuration)
        {
            _configuration = configuration;
        }

        public string HashPassword(User user, string password)
        {
            return _hasher.HashPassword(user, password);
        }

        public bool VerificarPassword(User user, string password)
        {
            try
            {
                return _hasher.VerifyHashedPassword(user, user.Password, password) != PasswordVerificationResult.Failed;
            }
            catch (FormatException)
            {
                // Contraseña guardada con el formato anterior: hay que restablecerla
                return false;
            }
        }

        public string GenerarJWT(User user)
        {
            var userClaims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, user.Id),
                new Claim(ClaimTypes.Name, user.UserName),
                new Claim(ClaimTypes.Role, user.Role),
            };

            var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuration["Jwt:Key"]!));
            var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256Signature);

            var jwtConfig = new JwtSecurityToken(
                claims: userClaims,
                expires: DateTime.UtcNow.AddHours(8), // igual que sessionTimeout en la App
                signingCredentials: credentials
                );

            return new JwtSecurityTokenHandler().WriteToken(jwtConfig);
        }
    }
}
