using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace DailyChallenges.Data;

public static class DbUpdateExceptionExtensions
{
    /// <summary>True when the save failed because of a UNIQUE or PRIMARY KEY constraint.</summary>
    public static bool IsUniqueViolation(this DbUpdateException ex)
    {
        for (Exception? inner = ex.InnerException; inner != null; inner = inner.InnerException)
        {
            if (inner is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation }) return true;
        }
        return false;
    }
}
