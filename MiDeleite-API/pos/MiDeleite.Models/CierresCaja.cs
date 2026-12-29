using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace MiDeleite.Models
{
    public class CierresCaja
    {
        public int Id { get; set; }
        public DateTime HoraApertura { get; set; }
        public DateTime HoraCierre { get; set; }
        public double Total { get; set; }
        public double MontoEfectivo { get; set; }
        public double MontoTarjeta { get; set; }
        public double MontoSinpe {  get; set; } 
        public int TotalTiquetes { get; set; }
        public double MontoApertura { get; set; }

    }
}
