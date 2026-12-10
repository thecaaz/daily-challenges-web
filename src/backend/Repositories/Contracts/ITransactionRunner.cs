namespace DailyChallenges.Repositories;

/// <summary>
/// Runs work inside one database transaction, at Postgres's default isolation (READ COMMITTED): transactions run
/// in parallel, so work that reads a row and then writes it locks the row first
/// (see <see cref="Contracts.IUserRepository.GetByIdForUpdateAsync"/>).
/// The transaction commits when the work completes; on any exception it rolls back, clears the
/// change tracker so no half-applied entities leak into later saves, and rethrows.
/// Cancelling the token is such an exception: the work is rolled back, never half-committed.
/// </summary>
public interface ITransactionRunner
{
    Task<T> RunAsync<T>(Func<Task<T>> work, CancellationToken ct);
}
