namespace DailyChallenges.DbMove;

public static class Report
{
    public static void Write(Verification verification, TextWriter output)
    {
        output.WriteLine($"  {"Table",-24} {"SQLite",7} {"Postgres",8}  {"Checksum",-12}  Result");
        foreach (var table in verification.Tables)
        {
            output.WriteLine($"  {table.Table,-24} {table.SqliteRows,7} {table.PostgresRows,8}  {table.Checksum,-12}  {(table.Passed ? "ok" : "DIFFERENT")}");
            foreach (var difference in table.Differences) output.WriteLine($"      {difference}");
        }

        foreach (var counter in verification.IdCounters.Where(counter => !counter.Passed))
            output.WriteLine($"  Id counter of {counter.Table} would hand out {counter.NextId}, but the highest id is {counter.HighestId}.");
        output.WriteLine($"  Id counters: {verification.IdCounters.Count(counter => counter.Passed)} of {verification.IdCounters.Count} past the highest id.");

        output.WriteLine(verification.Passed ? "Verification passed." : "VERIFICATION FAILED.");
    }
}
