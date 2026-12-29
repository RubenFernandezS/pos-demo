FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /App

# Copiar archivos de proyecto para restore
COPY mideleite-api/mideleite-api.csproj ./mideleite-api/
COPY MiDeleite.AccessData/MiDeleite.AccessData.csproj ./MiDeleite.AccessData/
COPY MiDeleite.Models/MiDeleite.Models.csproj ./MiDeleite.Models/

# Restore dependencies del proyecto principal (esto restaurará las dependencias)
RUN dotnet restore ./mideleite-api/mideleite-api.csproj

# Copiar todo el código fuente
COPY . ./

# Build y publish el proyecto principal
RUN dotnet publish ./mideleite-api/mideleite-api.csproj -c Release -o out



FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /App
COPY --from=build /App/out .

# Copiar el certificado CA al contenedor
COPY certs/ca.pem /app/certs/ca.pem

ENTRYPOINT ["dotnet", "mideleite-api.dll"]