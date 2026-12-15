using System.Diagnostics;
using Npgsql;

namespace DailyChallenges.DbMove;

/// <summary>
/// A named entry point instead of top-level statements: those would add a second global <c>Program</c> class next to
/// the backend's in the integration tests, which reference both.
/// </summary>
public static class Cli
{
    private const string ConnectionStringVariable = "ConnectionStrings__Default";
    private const int Matches = 0;
    private const int Differs = 1;
    private const int UsageError = 2;

    private const string Usage = """
        Copies a Daily Challenges SQLite database (last 1.x release) into Postgres and checks the copy.

          dbmove copy   <sqlite-file>   Create the schema, copy every row, move the id counters, then verify.
          dbmove verify <sqlite-file>   Compare every row and id counter again; changes nothing.

        The Postgres connection string comes from ConnectionStrings__Default, as for the backend.
        Exit code 0 when the copy matches, 1 when it does not, 2 on a usage error.
        """;

    public static async Task<int> Main(string[] args)
    {
        if (args is not [var command and ("copy" or "verify"), var sqlitePath])
        {
            Console.Error.WriteLine(Usage);
            return UsageError;
        }

        var configured = Environment.GetEnvironmentVariable(ConnectionStringVariable);
        if (string.IsNullOrEmpty(configured))
        {
            Console.Error.WriteLine($"Set {ConnectionStringVariable} to the Postgres connection string.");
            return UsageError;
        }
        var postgres = WithoutKerberos(configured);

        var stopwatch = Stopwatch.StartNew();
        using var source = new SqliteSource(sqlitePath);
        if (command == "copy")
        {
            Console.WriteLine("Copying:");
            await Copier.CopyAsync(source, postgres, Console.Out);
            Console.WriteLine($"Copied in {stopwatch.Elapsed.TotalSeconds:F1} s.");
        }

        Console.WriteLine("Verifying:");
        var verification = await Verifier.VerifyAsync(source, postgres);
        Report.Write(verification, Console.Out);
        Console.WriteLine($"Done in {stopwatch.Elapsed.TotalSeconds:F1} s.");
        return verification.Passed ? Matches : Differs;
    }

    /// <summary>Like the backend: the image has no Kerberos library, and trying GSS encryption only prints an error.</summary>
    private static string WithoutKerberos(string connectionString) =>
        new NpgsqlConnectionStringBuilder(connectionString) { GssEncryptionMode = GssEncryptionMode.Disable }.ConnectionString;
}
