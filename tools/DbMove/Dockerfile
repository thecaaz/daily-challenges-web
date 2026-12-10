# The move tool (see tools/DbMove/README.md). Build context: repository root, like the backend's image.
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY src/backend/DailyChallenges.csproj src/backend/
COPY tools/DbMove/DbMove.csproj tools/DbMove/
RUN dotnet restore tools/DbMove/DbMove.csproj

COPY src/backend/ src/backend/
COPY tools/DbMove/ tools/DbMove/
RUN dotnet publish tools/DbMove/DbMove.csproj -c Release -o /app --no-restore

# The ASP.NET runtime: the tool uses the backend's assembly for the schema.
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
USER $APP_UID
ENTRYPOINT ["dotnet", "dbmove.dll"]
