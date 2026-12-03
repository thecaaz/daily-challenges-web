namespace DailyChallenges.Services;

/// <summary>
/// BCrypt hashing and verification with a process-wide cap on how many run at once (half the cores). Each BCrypt
/// call costs on the order of 100 ms of CPU, and the per-client limits still allow many in parallel from many
/// addresses; without a cap, a burst of logins could saturate every core. Over the cap, callers wait their turn.
/// </summary>
public sealed class PasswordHasher : IDisposable
{
    private readonly SemaphoreSlim _slots = new(Math.Max(1, Environment.ProcessorCount / 2));

    public Task<string> HashAsync(string password, CancellationToken ct) =>
        RunAsync(() => BCrypt.Net.BCrypt.HashPassword(password), ct);

    public Task<bool> VerifyAsync(string password, string hash, CancellationToken ct) =>
        RunAsync(() => BCrypt.Net.BCrypt.Verify(password, hash), ct);

    public void Dispose() => _slots.Dispose();

    private async Task<T> RunAsync<T>(Func<T> work, CancellationToken ct)
    {
        await _slots.WaitAsync(ct);
        try
        {
            return work();
        }
        finally
        {
            _slots.Release();
        }
    }
}
