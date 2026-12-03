using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DailyChallenges.Migrations
{
    /// <inheritdoc />
    public partial class AddLeagueInvitationInviteeIndex : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_LeagueInvitations_InviteeId",
                table: "LeagueInvitations");

            migrationBuilder.CreateIndex(
                name: "IX_LeagueInvitations_InviteeId_Status",
                table: "LeagueInvitations",
                columns: new[] { "InviteeId", "Status" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_LeagueInvitations_InviteeId_Status",
                table: "LeagueInvitations");

            migrationBuilder.CreateIndex(
                name: "IX_LeagueInvitations_InviteeId",
                table: "LeagueInvitations",
                column: "InviteeId");
        }
    }
}
