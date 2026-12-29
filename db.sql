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
-- Table structure for table `bill`
--

DROP TABLE IF EXISTS `bill`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bill` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `IdClient` int NOT NULL,
  `Date` datetime NOT NULL,
  `Total` decimal(18,2) NOT NULL,
  `Status` int NOT NULL,
  `MontoEfectivo` decimal(18,2) DEFAULT NULL,
  `MontoTarjeta` decimal(18,2) DEFAULT NULL,
  `MontoSinpe` decimal(18,2) DEFAULT NULL,
  `NoReferenciaTarjeta` int DEFAULT NULL,
  `NoReferenciaSinpe` int DEFAULT NULL,
  PRIMARY KEY (`Id`),
  KEY `FK_Bills_Clients_IdClient` (`IdClient`),
  CONSTRAINT `FK_Bills_Clients_IdClient` FOREIGN KEY (`IdClient`) REFERENCES `client` (`Id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `category`
--

DROP TABLE IF EXISTS `category`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `category` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `Name` text NOT NULL,
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `cierrescaja`
--

DROP TABLE IF EXISTS `cierrescaja`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cierrescaja` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `HoraApertura` datetime NOT NULL,
  `HoraCierre` datetime NOT NULL,
  `Total` double NOT NULL,
  `MontoEfectivo` double NOT NULL,
  `MontoTarjeta` double NOT NULL,
  `MontoSinpe` double NOT NULL,
  `TotalTiquetes` int NOT NULL,
  `MontoApertura` double NOT NULL DEFAULT '0',
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `client`
--

DROP TABLE IF EXISTS `client`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `client` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `Name` text NOT NULL,
  `Cedula` text NOT NULL,
  `PhoneNumber` text NOT NULL,
  `Type` text NOT NULL,
  `Email` text NOT NULL,
  `Address` text NOT NULL,
  `Status` int NOT NULL,
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `concept`
--

DROP TABLE IF EXISTS `concept`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `concept` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `IdBill` int NOT NULL,
  `Quantity` int NOT NULL,
  `Price` double NOT NULL,
  `IdProduct` int NOT NULL,
  `Status` int NOT NULL,
  `SubTotal` double NOT NULL DEFAULT '0',
  PRIMARY KEY (`Id`),
  KEY `FK_Bills_Concept_IdBill` (`IdBill`),
  KEY `FK_Products_Concept_IdProduct` (`IdProduct`),
  CONSTRAINT `FK_Bills_Concept_IdBill` FOREIGN KEY (`IdBill`) REFERENCES `bill` (`Id`) ON DELETE CASCADE,
  CONSTRAINT `FK_Products_Concept_IdProduct` FOREIGN KEY (`IdProduct`) REFERENCES `product` (`Id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `product`
--

DROP TABLE IF EXISTS `product`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `Name` text NOT NULL,
  `Description` text NOT NULL,
  `Price` decimal(18,2) NOT NULL,
  `Cost` decimal(18,2) NOT NULL,
  `Stock` int NOT NULL,
  `IdCategory` int NOT NULL,
  `Status` int NOT NULL,
  PRIMARY KEY (`Id`),
  KEY `FK_Product_Category_IdCategory` (`IdCategory`),
  CONSTRAINT `FK_Product_Category_IdCategory` FOREIGN KEY (`IdCategory`) REFERENCES `category` (`Id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `user`
--

DROP TABLE IF EXISTS `user`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user` (
  `id` varchar(10) NOT NULL,
  `userName` varchar(100) NOT NULL,
  `name` varchar(200) NOT NULL,
  `password` varchar(400) NOT NULL,
  `role` varchar(45) NOT NULL,
  `status` int NOT NULL,
  UNIQUE KEY `id_UNIQUE` (`id`),
  UNIQUE KEY `userName_UNIQUE` (`userName`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-11-06 15:08:48
