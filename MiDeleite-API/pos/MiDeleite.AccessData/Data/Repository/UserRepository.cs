using MiDeleite.AccessData.Data.Repository.IRepository;
using MiDeleite.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace MiDeleite.AccessData.Data.Repository
{

    public class UserRepository : Repository<User>, IUserRepository
    {
        private readonly ApplicationDbContext _context;

        public UserRepository(ApplicationDbContext context) : base (context)
        {
            _context = context;
        }

        public void Update(User user)
        {
            var obj = _context.User.FirstOrDefault(p => p.Id == user.Id);
            obj.Name = user.Name;
            obj.UserName = user.UserName;
            obj.Password = user.Password;
            obj.Role = user.Role;    

            _context.SaveChanges();
        }

        public User GetUserById(string id)
        {
            var user = _context.User.FirstOrDefault(u => u.Id == id);

            return user != null ? user : null;
        }

        public void ChangeStatus(User user)
        {
            var obj = _context.User.FirstOrDefault(c => c.Id == user.Id);
            obj.Status = user.Status;

            _context.SaveChanges();
        }
    }
}
