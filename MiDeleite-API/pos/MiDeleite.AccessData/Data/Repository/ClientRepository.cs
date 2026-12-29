
using MiDeleite.AccessData.Data.Repository.IRepository;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using MiDeleite.Models;

namespace MiDeleite.AccessData.Data.Repository
{
    public class ClientRepository : Repository<Client>, IClientRepository
    {
        private readonly ApplicationDbContext _context;

        public ClientRepository(ApplicationDbContext context) : base (context)
        {
            _context = context;
        }

        public void Update(Client client)
        {
            var obj = _context.Client.FirstOrDefault(c => c.Id == client.Id);
            obj.Name = client.Name;
            obj.Cedula = client.Cedula;
            obj.PhoneNumber = client.PhoneNumber;
            obj.Type = client.Type;
            obj.Email = client.Email;
            obj.Address = client.Address;
            obj.Status = client.Status;

            //_context.SaveChanges();
        }

        public void ChangeStatus(Client client)
        {
            var obj = _context.Client.FirstOrDefault(c => c.Id == client.Id);
            obj.Status = client.Status;

            _context.SaveChanges();
        }
    }
}
