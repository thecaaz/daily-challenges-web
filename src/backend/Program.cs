using DailyChallenges.Startup;

var builder = WebApplication.CreateBuilder(args);

builder.Services
    .AddApiControllers()
    .AddPersistence(builder.Configuration)
    .AddFrontendCors(builder.Configuration)
    .AddSharedInfrastructure()
    .AddGameServices()
    .AddSubmissionServices()
    .AddScoringDayServices()
    .AddXpServices(builder.Configuration)
    .AddUserServices()
    .AddAchievementServices()
    .AddFriendServices()
    .AddLeagueServices()
    .AddAdminServices()
    .AddDashboardServices()
    .AddInfoServices()
    .AddSessionServices(builder.Configuration)
    .AddJwtAuthentication(builder.Configuration)
    .AddForwardedHeadersFromConfiguration()
    .AddAuthRateLimiting(builder.Configuration);

builder.AddObservability();

var app = builder.Build();

app.ValidateCriticalOptions()
    .UseApiPipeline()
    .MapHealthEndpoints()
    .MigrateDatabase()
    .Run();
