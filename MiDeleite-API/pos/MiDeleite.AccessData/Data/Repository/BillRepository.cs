
using MiDeleite.AccessData.Data.Repository.IRepository;
using MiDeleite.Models;

namespace MiDeleite.AccessData.Data.Repository
{
    public class BillRepository : Repository<Bill>, IBillRepository
    {
        private readonly ApplicationDbContext _context;

        public BillRepository(ApplicationDbContext context) : base (context)
        {
            _context = context;
        }

        public void Update(Bill bill)
        {
            var obj = _context.Bill.FirstOrDefault(c => c.Id == bill.Id);
            obj.Date = bill.Date;
            obj.Total = bill.Total;
            obj.Status = bill.Status;
            obj.MontoEfectivo = bill.MontoEfectivo;
            obj.MontoTarjeta = bill.MontoTarjeta;
            obj.MontoSinpe = bill.MontoSinpe;
            obj.NoReferenciaTarjeta = bill.NoReferenciaTarjeta;
            obj.NoReferenciaSinpe = bill.NoReferenciaSinpe;

            _context.SaveChanges();
        }

        public void ChangeStatus(Bill bill) 
        {
            var obj = _context.Bill.FirstOrDefault(c => c.Id == bill.Id);
            obj.Status = bill.Status;

            _context.SaveChanges();
        }
    }
}
