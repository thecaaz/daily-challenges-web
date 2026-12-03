using System.Security.Cryptography;
using DailyChallenges.Data;
using DailyChallenges.DTOs;
using DailyChallenges.Exceptions;
using DailyChallenges.Mapping;
using DailyChallenges.Models;
using DailyChallenges.Repositories;
using DailyChallenges.Repositories.Contracts;
using DailyChallenges.Services.Contracts;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace DailyChallenges.Services;

public sealed class RegistrationService(
    IUserRepository users,
    ITransactionRunner transactions,
    LevelCalculator levels,
    TimeProvider time,
    PasswordHasher passwords,
    IOptions<AdminBootstrapOptions> adminBootstrap,
    IHostEnvironment environment) : IRegistrationService
{
    private const string UsernameTakenMessage = "Username already taken";
    private const int MaxInitialTokenVersion = 1 << 30;

    /// <summary>The password is hashed before the transaction starts, so the write lock isn't held for the BCrypt work.</summary>
    public async Task<UserDto> RegisterAsync(string username, string password, CancellationToken ct)
    {
        var name = CredentialRules.ValidateUsername(username);
        CredentialRules.ValidatePassword(password);
        var passwordHash = await passwords.HashAsync(password, ct);

        var user = await CreateUserAsync(name, passwordHash, ct);

        return DtoMapper.ToDto(user, levels, time.GetUtcNow().UtcDateTime);
    }

    /// <summary>
    /// The existence check, the first-admin check and the insert run in one BEGIN IMMEDIATE
    /// transaction, serialized with other registrations, so two concurrent first registrations can't
    /// both become admin. The NOCASE unique index on Username is the last line of defence.
    /// </summary>
    private async Task<User> CreateUserAsync(string username, string passwordHash, CancellationToken ct)
    {
        try
        {
            return await transactions.RunAsync(() => InsertNewUserAsync(username, passwordHash, ct), ct);
        }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation())
        {
            throw new ConflictException(UsernameTakenMessage);
        }
    }

    private async Task<User> InsertNewUserAsync(string username, string passwordHash, CancellationToken ct)
    {
        if (await users.ExistsWithUsernameAsync(username, ct))
            throw new ConflictException(UsernameTakenMessage);

        var isAdmin = await ShouldBecomeAdminAsync(username, ct);
        return await users.CreateAsync(new User
        {
            Username = username,
            PasswordHash = passwordHash,
            IsAdmin = isAdmin,
            TokenVersion = NewTokenVersion()
        }, ct);
    }

    /// <summary>
    /// A random start, not 0: SQLite table rebuilds (EF AlterColumn) reset the Users AUTOINCREMENT counter, so a
    /// deleted user's id can be handed out again, and the deleted user's refresh cookie (id + tv) must not fit
    /// the new account. Below 2^30, so the version can be incremented (in C# or in SQL) without leaving the int range.
    /// </summary>
    private static int NewTokenVersion() => RandomNumberGenerator.GetInt32(MaxInitialTokenVersion);

    /// <summary>
    /// With Admin:BootstrapUsername set, that username becomes admin while there is no admin yet. Without it,
    /// the first account does, except in Production: a public instance on a fresh database would otherwise
    /// hand admin to whoever happens to register first.
    /// </summary>
    private async Task<bool> ShouldBecomeAdminAsync(string username, CancellationToken ct)
    {
        var bootstrapUsername = adminBootstrap.Value.BootstrapUsername?.Trim();
        if (!string.IsNullOrEmpty(bootstrapUsername))
            return string.Equals(username, bootstrapUsername, StringComparison.OrdinalIgnoreCase) && !await users.AnyAdminAsync(ct);

        return !environment.IsProduction() && await users.IsEmptyAsync(ct);
    }
}
