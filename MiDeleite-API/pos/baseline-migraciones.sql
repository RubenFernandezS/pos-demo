-- Solo para una base creada con el antiguo db.sql (antes de las migraciones).
-- Ejecutar una vez, con respaldo previo, y después: dotnet ef database update
-- Iguala el esquema a la migración "Inicial" y la marca como aplicada.
ALTER TABLE `user` ADD PRIMARY KEY (`id`), DROP INDEX `id_UNIQUE`;
ALTER TABLE `bill`
  MODIFY `MontoEfectivo` decimal(18,2) NOT NULL,
  MODIFY `MontoTarjeta` decimal(18,2) NOT NULL,
  MODIFY `MontoSinpe` decimal(18,2) NOT NULL,
  MODIFY `NoReferenciaTarjeta` int NOT NULL,
  MODIFY `NoReferenciaSinpe` int NOT NULL;
CREATE TABLE IF NOT EXISTS `__EFMigrationsHistory` (
  `MigrationId` varchar(150) NOT NULL,
  `ProductVersion` varchar(32) NOT NULL,
  PRIMARY KEY (`MigrationId`)
) CHARACTER SET=utf8mb4;
INSERT INTO `__EFMigrationsHistory` VALUES ('20261230021137_Inicial', '9.0.9');
