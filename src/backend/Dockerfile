# Build context: repository root (see docker-compose.yml / release workflow).
FROM mcr.microsoft.com/dotnet/sdk:10.0@sha256:046c6df62a10abcd536338aeefa0aba0faa63d028f35250e50ef62feb2a034db AS build
WORKDIR /src

# Restore first, from the project file only, so the restore layer is cached
# until package references change.
COPY src/backend/DailyChallenges.csproj src/backend/
RUN dotnet restore src/backend/DailyChallenges.csproj

# Then copy the sources and publish.
COPY src/backend/ src/backend/
RUN dotnet publish src/backend/DailyChallenges.csproj -c Release -o /app --no-restore
# The release pipeline writes src/backend/release-info.json before building; make sure it ships.
RUN if [ -f src/backend/release-info.json ]; then cp src/backend/release-info.json /app/release-info.json; fi

FROM mcr.microsoft.com/dotnet/aspnet:10.0@sha256:8f53668f73aeeaa7a97b2306c11c982889bbb9e2f30f2054e791ebc42658aa1c
WORKDIR /app
COPY --from=build /app .

# SQLite lives in /data (named volume). Create it owned by the non-root app user
# ($APP_UID is provided by the aspnet base image) so the DB and its WAL/SHM files are writable.
RUN mkdir -p /data && chown "$APP_UID:$APP_UID" /data
USER $APP_UID

ENV ASPNETCORE_URLS=http://+:5000

EXPOSE 5000
ENTRYPOINT ["dotnet", "DailyChallenges.dll"]
