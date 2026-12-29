using MiDeleite.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace MiDeleite.AccessData.Data.Repository.IRepository
{
    public interface IUserRepository : IRepository<User>
    {
        void Update(User user);
        User GetUserById(string id);
        void ChangeStatus(User user);
    }
}
