using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DailyChallenges.Migrations
{
    /// <summary>
    /// Drops Submissions.ScreenshotData once the previous migration has copied every screenshot into
    /// SubmissionScreenshots. SQLite rebuilds the table for this, outside a transaction, which is why it is a
    /// migration of its own. Down copies the screenshots back before the previous migration drops their table.
    /// </summary>
    public partial class DropSubmissionScreenshotData : Migration
    {
        private const string CopyScreenshotsBackToSubmissions =
            "UPDATE Submissions SET ScreenshotData = " +
            "(SELECT Data FROM SubmissionScreenshots WHERE SubmissionId = Submissions.Id) " +
            "WHERE Id IN (SELECT SubmissionId FROM SubmissionScreenshots);";

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ScreenshotData",
                table: "Submissions");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<byte[]>(
                name: "ScreenshotData",
                table: "Submissions",
                type: "BLOB",
                nullable: false,
                defaultValue: new byte[0]);

            migrationBuilder.Sql(CopyScreenshotsBackToSubmissions);
        }
    }
}
