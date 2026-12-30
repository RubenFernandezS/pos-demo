-- MySQL dump 10.13  Distrib 8.0.43, for Win64 (x86_64)
--
-- Host: localhost    Database: mideleite
-- ------------------------------------------------------
-- Server version	8.0.34

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Dumping data for table `bill`
--

LOCK TABLES `bill` WRITE;
/*!40000 ALTER TABLE `bill` DISABLE KEYS */;
INSERT INTO `bill` (`Id`,`IdClient`,`Date`,`Total`,`Status`,`MontoEfectivo`,`MontoTarjeta`,`MontoSinpe`,`NoReferenciaTarjeta`,`NoReferenciaSinpe`) VALUES (1,1,'2025-10-22 07:47:57',2400.00,0,2400.00,0.00,0.00,NULL,NULL),(2,1,'2025-10-22 08:33:32',3600.00,1,0.00,3600.00,0.00,'256',NULL),(3,1,'2025-10-22 08:37:12',4800.00,1,0.00,0.00,4800.00,NULL,'1124'),(4,1,'2025-10-24 09:27:50',2900.00,1,2900.00,0.00,0.00,NULL,NULL),(5,1,'2025-10-24 09:29:59',2200.00,1,2200.00,0.00,0.00,NULL,NULL),(6,1,'2025-10-24 09:38:01',3600.00,1,0.00,0.00,3600.00,NULL,'2323'),(7,1,'2025-10-24 09:40:03',2400.00,1,2400.00,0.00,0.00,NULL,NULL);
/*!40000 ALTER TABLE `bill` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `category`
--

LOCK TABLES `category` WRITE;
/*!40000 ALTER TABLE `category` DISABLE KEYS */;
INSERT INTO `category` (`Id`,`Name`) VALUES (1,'Helado'),(2,'Bebida');
/*!40000 ALTER TABLE `category` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `cierrescaja`
--

LOCK TABLES `cierrescaja` WRITE;
/*!40000 ALTER TABLE `cierrescaja` DISABLE KEYS */;
/*!40000 ALTER TABLE `cierrescaja` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `client`
--

LOCK TABLES `client` WRITE;
/*!40000 ALTER TABLE `client` DISABLE KEYS */;
INSERT INTO `client` (`Id`,`Name`,`Cedula`,`PhoneNumber`,`Type`,`Email`,`Address`,`Status`) VALUES (1,'Sin Cliente','0','0','Fisico','n/a','n/a',1);
/*!40000 ALTER TABLE `client` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `concept`
--

LOCK TABLES `concept` WRITE;
/*!40000 ALTER TABLE `concept` DISABLE KEYS */;
INSERT INTO `concept` (`Id`,`IdBill`,`Quantity`,`Price`,`IdProduct`,`Status`,`SubTotal`) VALUES (1,1,2,1200,1,1,2400),(2,2,3,1200,1,1,3600),(3,3,4,1200,1,1,4800),(4,4,1,500,2,1,500),(5,4,2,1200,1,1,2400),(6,5,2,500,2,1,1000),(7,5,1,1200,3,1,1200),(8,6,3,1200,3,1,3600),(9,7,2,1200,3,1,2400);
/*!40000 ALTER TABLE `concept` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `product`
--

LOCK TABLES `product` WRITE;
/*!40000 ALTER TABLE `product` DISABLE KEYS */;
INSERT INTO `product` (`Id`,`Name`,`Description`,`Price`,`Cost`,`Stock`,`IdCategory`,`Status`) VALUES (1,'Chocoleta','Chocoleta Dos Pinos',1200.00,1000.00,15,1,1),(2,'Cono','Cono grande',500.00,400.00,26,1,1),(3,'Pepsi','Pepsi de 2 litros',1200.00,1000.00,8,2,1),(4,'Mio','Helado Dos Pinos',1500.00,1200.00,10,1,1),(5,'Cero','Helado',1200.00,100.00,2,1,1),(6,'Mio','string',1500.00,1200.00,10,1,1);
/*!40000 ALTER TABLE `product` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `user`
--

LOCK TABLES `user` WRITE;
/*!40000 ALTER TABLE `user` DISABLE KEYS */;
-- Sin usuarios: crear el primero con el comando create-admin (ver MiDeleite-API/pos/README.md)
/*!40000 ALTER TABLE `user` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-11-06 15:18:23
