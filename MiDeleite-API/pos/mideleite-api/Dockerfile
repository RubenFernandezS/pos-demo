FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /App

# Copiar archivo de solución desde mideleite-api
COPY mideleite-api/mideleite-api.sln ./

# Copiar archivos de proyecto para restore
COPY mideleite-api/mideleite-api.csproj ./mideleite-api/
COPY MiDeleite.AccessData/MiDeleite.AccessData.csproj ./MiDeleite.AccessData/
COPY MiDeleite.Models/MiDeleite.Models.csproj ./MiDeleite.Models/

COPY ca.pem /certs/ca.pem

# Restore dependencies
RUN dotnet restore ./mideleite-api.sln

# Copiar todo el código fuente
COPY . ./

# Build y publish el proyecto principal
RUN dotnet publish ./mideleite-api/mideleite-api.csproj -c Release -o out

FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /App
COPY --from=build /App/out .
ENTRYPOINT ["dotnet", "mideleite-api.dll"]