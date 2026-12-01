using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DailyChallenges.Migrations
{
    /// <summary>
    /// Copies every submission screenshot from Submissions.ScreenshotData into the new SubmissionScreenshots
    /// table, in one transaction. The column is dropped by the next migration (a table rebuild that cannot run
    /// in a transaction), so a failure there never leaves a screenshot behind.
    /// </summary>
    public partial class MoveSubmissionScreenshotsToOwnTable : Migration
    {
        private const string CopyScreenshotsToOwnTable =
            "INSERT INTO SubmissionScreenshots (SubmissionId, Data) SELECT Id, ScreenshotData FROM Submissions;";

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "SubmissionScreenshots",
                columns: table => new
                {
                    SubmissionId = table.Column<int>(type: "INTEGER", nullable: false),
                    Data = table.Column<byte[]>(type: "BLOB", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SubmissionScreenshots", x => x.SubmissionId);
                    table.ForeignKey(
                        name: "FK_SubmissionScreenshots_Submissions_SubmissionId",
                        column: x => x.SubmissionId,
                        principalTable: "Submissions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.Sql(CopyScreenshotsToOwnTable);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "SubmissionScreenshots");
        }
    }
}
