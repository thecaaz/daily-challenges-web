-- Schema of the last 1.x release's SQLite database (migration 20261203221709_AddAdminAuditEntries),
-- taken from sqlite_master without any rows. Tests build a SQLite file from it to test the move to Postgres.

CREATE TABLE "AdminAuditEntries" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_AdminAuditEntries" PRIMARY KEY AUTOINCREMENT,
    "CreatedAt" TEXT NOT NULL,
    "AdminUserId" INTEGER NOT NULL,
    "Action" TEXT NOT NULL,
    "TargetUserId" INTEGER NOT NULL,
    "Details" TEXT NULL
);

CREATE TABLE "Favorites" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_Favorites" PRIMARY KEY AUTOINCREMENT,
    "UserId" INTEGER NOT NULL,
    "GameId" INTEGER NOT NULL,
    "CreatedAt" TEXT NOT NULL,
    CONSTRAINT "FK_Favorites_Games_GameId" FOREIGN KEY ("GameId") REFERENCES "Games" ("Id") ON DELETE CASCADE,
    CONSTRAINT "FK_Favorites_Users_UserId" FOREIGN KEY ("UserId") REFERENCES "Users" ("Id") ON DELETE CASCADE
);

CREATE TABLE "FriendRequests" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_FriendRequests" PRIMARY KEY AUTOINCREMENT,
    "SenderId" INTEGER NOT NULL,
    "ReceiverId" INTEGER NOT NULL,
    "Status" INTEGER NOT NULL,
    "CreatedAt" TEXT NOT NULL,
    "UpdatedAt" TEXT NULL, "UserHighId" AS (max([SenderId], [ReceiverId])), "UserLowId" AS (min([SenderId], [ReceiverId])),
    CONSTRAINT "FK_FriendRequests_Users_ReceiverId" FOREIGN KEY ("ReceiverId") REFERENCES "Users" ("Id") ON DELETE RESTRICT,
    CONSTRAINT "FK_FriendRequests_Users_SenderId" FOREIGN KEY ("SenderId") REFERENCES "Users" ("Id") ON DELETE CASCADE
);

CREATE TABLE "Games" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_Games" PRIMARY KEY AUTOINCREMENT,
    "Description" TEXT NULL,
    "Name" TEXT NOT NULL,
    "RankingMode" INTEGER NOT NULL,
    "ResetTime" TEXT NOT NULL,
    "ScreenshotContentType" TEXT NULL,
    "ScreenshotData" BLOB NULL,
    "Url" TEXT NULL
);

CREATE TABLE "LeagueInvitations" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_LeagueInvitations" PRIMARY KEY AUTOINCREMENT,
    "LeagueId" INTEGER NOT NULL,
    "InviterId" INTEGER NOT NULL,
    "InviteeId" INTEGER NULL,
    "Token" TEXT NULL,
    "Status" INTEGER NOT NULL,
    "CreatedAt" TEXT NOT NULL,
    "UpdatedAt" TEXT NULL,
    "ExpiresAt" TEXT NULL,
    CONSTRAINT "FK_LeagueInvitations_Leagues_LeagueId" FOREIGN KEY ("LeagueId") REFERENCES "Leagues" ("Id") ON DELETE CASCADE,
    CONSTRAINT "FK_LeagueInvitations_Users_InviteeId" FOREIGN KEY ("InviteeId") REFERENCES "Users" ("Id") ON DELETE SET NULL,
    CONSTRAINT "FK_LeagueInvitations_Users_InviterId" FOREIGN KEY ("InviterId") REFERENCES "Users" ("Id") ON DELETE RESTRICT
);

CREATE TABLE "LeagueMembers" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_LeagueMembers" PRIMARY KEY AUTOINCREMENT,
    "LeagueId" INTEGER NOT NULL,
    "UserId" INTEGER NOT NULL,
    "Role" INTEGER NOT NULL,
    "JoinedAt" TEXT NOT NULL,
    CONSTRAINT "FK_LeagueMembers_Leagues_LeagueId" FOREIGN KEY ("LeagueId") REFERENCES "Leagues" ("Id") ON DELETE CASCADE,
    CONSTRAINT "FK_LeagueMembers_Users_UserId" FOREIGN KEY ("UserId") REFERENCES "Users" ("Id") ON DELETE CASCADE
);

CREATE TABLE "Leagues" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_Leagues" PRIMARY KEY AUTOINCREMENT,
    "Name" TEXT NOT NULL,
    "OwnerId" INTEGER NOT NULL,
    "CreatedAt" TEXT NOT NULL,
    CONSTRAINT "FK_Leagues_Users_OwnerId" FOREIGN KEY ("OwnerId") REFERENCES "Users" ("Id") ON DELETE RESTRICT
);

CREATE TABLE "Notifications" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_Notifications" PRIMARY KEY AUTOINCREMENT,
    "ActorUserId" INTEGER NULL,
    "CreatedAt" TEXT NOT NULL,
    "GameId" INTEGER NULL,
    "IsRead" INTEGER NOT NULL,
    "Message" TEXT NOT NULL,
    "Rank" INTEGER NULL,
    "ScoringDay" TEXT NOT NULL,
    "Type" TEXT NOT NULL,
    "UserId" INTEGER NOT NULL,
    CONSTRAINT "FK_Notifications_Games_GameId" FOREIGN KEY ("GameId") REFERENCES "Games" ("Id") ON DELETE SET NULL,
    CONSTRAINT "FK_Notifications_Users_ActorUserId" FOREIGN KEY ("ActorUserId") REFERENCES "Users" ("Id") ON DELETE SET NULL,
    CONSTRAINT "FK_Notifications_Users_UserId" FOREIGN KEY ("UserId") REFERENCES "Users" ("Id") ON DELETE CASCADE
);

CREATE TABLE "RevokedRefreshTokens" (
    "Jti" TEXT NOT NULL CONSTRAINT "PK_RevokedRefreshTokens" PRIMARY KEY,
    "ExpiresAt" TEXT NOT NULL
, "Reason" INTEGER NOT NULL DEFAULT 0, "RevokedAt" TEXT NULL);

CREATE TABLE "ScoringDayResults" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_ScoringDayResults" PRIMARY KEY AUTOINCREMENT,
    "GameId" INTEGER NOT NULL,
    "ScoringDay" TEXT NOT NULL,
    "WinnerUserId" INTEGER NULL,
    "ProcessedAt" TEXT NOT NULL,
    CONSTRAINT "FK_ScoringDayResults_Games_GameId" FOREIGN KEY ("GameId") REFERENCES "Games" ("Id") ON DELETE CASCADE,
    CONSTRAINT "FK_ScoringDayResults_Users_WinnerUserId" FOREIGN KEY ("WinnerUserId") REFERENCES "Users" ("Id") ON DELETE SET NULL
);

CREATE TABLE "SubmissionScreenshots" (
    "SubmissionId" INTEGER NOT NULL CONSTRAINT "PK_SubmissionScreenshots" PRIMARY KEY,
    "Data" BLOB NOT NULL,
    CONSTRAINT "FK_SubmissionScreenshots_Submissions_SubmissionId" FOREIGN KEY ("SubmissionId") REFERENCES "Submissions" ("Id") ON DELETE CASCADE
);

CREATE TABLE "SubmissionThumbnails" (
    "SubmissionId" INTEGER NOT NULL CONSTRAINT "PK_SubmissionThumbnails" PRIMARY KEY,
    "Data" BLOB NOT NULL,
    "ContentType" TEXT NOT NULL,
    CONSTRAINT "FK_SubmissionThumbnails_Submissions_SubmissionId" FOREIGN KEY ("SubmissionId") REFERENCES "Submissions" ("Id") ON DELETE CASCADE
);

CREATE TABLE "Submissions" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_Submissions" PRIMARY KEY AUTOINCREMENT,
    "CreatedAt" TEXT NOT NULL,
    "GameId" INTEGER NOT NULL,
    "Score" TEXT NOT NULL,
    "ScoreValue" REAL NULL,
    "ScoringDay" TEXT NOT NULL,
    "ScreenshotContentType" TEXT NOT NULL,
    "UserId" INTEGER NULL,
    "Username" TEXT NULL,
    "XpAwarded" INTEGER NULL,
    CONSTRAINT "FK_Submissions_Games_GameId" FOREIGN KEY ("GameId") REFERENCES "Games" ("Id") ON DELETE CASCADE,
    CONSTRAINT "FK_Submissions_Users_UserId" FOREIGN KEY ("UserId") REFERENCES "Users" ("Id") ON DELETE SET NULL
);

CREATE TABLE "UserAchievements" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_UserAchievements" PRIMARY KEY AUTOINCREMENT,
    "UserId" INTEGER NOT NULL,
    "AchievementId" TEXT NOT NULL,
    "UnlockedAt" TEXT NOT NULL,
    CONSTRAINT "FK_UserAchievements_Users_UserId" FOREIGN KEY ("UserId") REFERENCES "Users" ("Id") ON DELETE CASCADE
);

CREATE TABLE "Users" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_Users" PRIMARY KEY AUTOINCREMENT,
    "IsAdmin" INTEGER NOT NULL,
    "LastSubmissionAt" TEXT NULL,
    "Level" INTEGER NOT NULL,
    "PasswordHash" TEXT NOT NULL,
    "Streak" INTEGER NOT NULL,
    "TokenVersion" INTEGER NOT NULL,
    "TotalXp" INTEGER NOT NULL,
    "Username" TEXT COLLATE NOCASE NOT NULL
);

CREATE TABLE "XpEvents" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_XpEvents" PRIMARY KEY AUTOINCREMENT,
    "UserId" INTEGER NOT NULL,
    "SubmissionId" INTEGER NULL,
    "GameId" INTEGER NULL,
    "ScoringDay" TEXT NULL,
    "Amount" INTEGER NOT NULL,
    "EventType" TEXT NOT NULL,
    "Details" TEXT NULL,
    "CreatedAt" TEXT NOT NULL,
    CONSTRAINT "FK_XpEvents_Games_GameId" FOREIGN KEY ("GameId") REFERENCES "Games" ("Id") ON DELETE SET NULL,
    CONSTRAINT "FK_XpEvents_Submissions_SubmissionId" FOREIGN KEY ("SubmissionId") REFERENCES "Submissions" ("Id") ON DELETE SET NULL,
    CONSTRAINT "FK_XpEvents_Users_UserId" FOREIGN KEY ("UserId") REFERENCES "Users" ("Id") ON DELETE CASCADE
);

CREATE TABLE "__EFMigrationsHistory" (
    "MigrationId" TEXT NOT NULL CONSTRAINT "PK___EFMigrationsHistory" PRIMARY KEY,
    "ProductVersion" TEXT NOT NULL
);

CREATE TABLE "__EFMigrationsLock" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK___EFMigrationsLock" PRIMARY KEY,
    "Timestamp" TEXT NOT NULL
);

CREATE INDEX "IX_AdminAuditEntries_TargetUserId_CreatedAt" ON "AdminAuditEntries" ("TargetUserId", "CreatedAt");

CREATE INDEX "IX_Favorites_GameId" ON "Favorites" ("GameId");

CREATE UNIQUE INDEX "IX_Favorites_UserId_GameId" ON "Favorites" ("UserId", "GameId");

CREATE INDEX "IX_FriendRequests_ReceiverId_Status" ON "FriendRequests" ("ReceiverId", "Status");

CREATE UNIQUE INDEX "IX_FriendRequests_SenderId_ReceiverId" ON "FriendRequests" ("SenderId", "ReceiverId");

CREATE UNIQUE INDEX "IX_FriendRequests_UserLowId_UserHighId" ON "FriendRequests" ("UserLowId", "UserHighId");

CREATE INDEX "IX_LeagueInvitations_InviteeId" ON "LeagueInvitations" ("InviteeId");

CREATE INDEX "IX_LeagueInvitations_InviterId" ON "LeagueInvitations" ("InviterId");

CREATE INDEX "IX_LeagueInvitations_LeagueId" ON "LeagueInvitations" ("LeagueId");

CREATE UNIQUE INDEX "IX_LeagueInvitations_LeagueId_InviteeId" ON "LeagueInvitations" ("LeagueId", "InviteeId") WHERE [Status] = 0 AND [InviteeId] IS NOT NULL;

CREATE UNIQUE INDEX "IX_LeagueInvitations_Token" ON "LeagueInvitations" ("Token") WHERE [Token] IS NOT NULL;

CREATE UNIQUE INDEX "IX_LeagueMembers_LeagueId_UserId" ON "LeagueMembers" ("LeagueId", "UserId");

CREATE INDEX "IX_LeagueMembers_UserId" ON "LeagueMembers" ("UserId");

CREATE INDEX "IX_Leagues_OwnerId" ON "Leagues" ("OwnerId");

CREATE INDEX "IX_Notifications_ActorUserId" ON "Notifications" ("ActorUserId");

CREATE INDEX "IX_Notifications_GameId" ON "Notifications" ("GameId");

CREATE INDEX "IX_Notifications_UserId_IsRead_CreatedAt" ON "Notifications" ("UserId", "IsRead", "CreatedAt");

CREATE INDEX "IX_RevokedRefreshTokens_ExpiresAt" ON "RevokedRefreshTokens" ("ExpiresAt");

CREATE UNIQUE INDEX "IX_ScoringDayResults_GameId_ScoringDay" ON "ScoringDayResults" ("GameId", "ScoringDay");

CREATE INDEX "IX_ScoringDayResults_WinnerUserId" ON "ScoringDayResults" ("WinnerUserId");

CREATE INDEX "IX_Submissions_GameId_CreatedAt" ON "Submissions" ("GameId", "CreatedAt");

CREATE INDEX "IX_Submissions_GameId_ScoringDay" ON "Submissions" ("GameId", "ScoringDay");

CREATE INDEX "IX_Submissions_GameId_UserId" ON "Submissions" ("GameId", "UserId");

CREATE UNIQUE INDEX "IX_Submissions_UserId_GameId_ScoringDay" ON "Submissions" ("UserId", "GameId", "ScoringDay") WHERE [UserId] IS NOT NULL;

CREATE UNIQUE INDEX "IX_UserAchievements_UserId_AchievementId" ON "UserAchievements" ("UserId", "AchievementId");

CREATE UNIQUE INDEX "IX_Users_Username" ON "Users" ("Username");

CREATE INDEX "IX_XpEvents_GameId" ON "XpEvents" ("GameId");

CREATE INDEX "IX_XpEvents_SubmissionId" ON "XpEvents" ("SubmissionId");

CREATE INDEX "IX_XpEvents_UserId_CreatedAt" ON "XpEvents" ("UserId", "CreatedAt");

CREATE UNIQUE INDEX "IX_XpEvents_UserId_GameId_ScoringDay_DayWin" ON "XpEvents" ("UserId", "GameId", "ScoringDay") WHERE [EventType] = 'day_win';

INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260322194021_InitialCreate', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260322200723_AddScreenshotBlob', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260322205257_AddGameImageBlob', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260322205949_AddGameReset', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260323084515_CreateUsers', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260323095901_AddUserIsAdmin', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260323101317_AddSubmissionUser', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260323130200_AddGameUrl', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260324092526_RemoveUniqueSubmissionPerUser', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260327220613_NumericScoreValue', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260328155347_MigrateValueToScoreValue', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260329113955_ScoringDayOnSubmission', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260329154100_AddXpAndLevel', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260331214921_AddNotificationsAndScoringDayResults', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260401202557_AddGameDescription', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260402055611_RankingMode', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260406210628_AddFavorites', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260411172013_AddFriendRequests', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260413191325_RemoveResetTimezoneId', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260421201915_MakeSubmissionScreenshotNonNullable', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260426195903_AddAchievements', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260429182116_AddLeagues', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260716165536_AddUniqueSubmissionPerUserPerGamePerDay', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20260720183454_SupportDecimalScoreValue', '7.0.0');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20261104221639_NormalizeImageContentTypes', '10.0.14');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20261104224220_UniqueDayWinXpEvent', '10.0.14');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20261104225341_UniqueUsernamesAndTokenRevocation', '10.0.14');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20261104230910_LeagueAndFriendIntegrity', '10.0.14');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20261104235359_RefreshTokenReuseDetection', '10.0.14');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20261201092329_MoveSubmissionScreenshotsToOwnTable', '10.0.14');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20261201092351_DropSubmissionScreenshotData', '10.0.14');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20261201095021_AddSubmissionThumbnails', '10.0.14');
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") VALUES ('20261203221709_AddAdminAuditEntries', '10.0.15');
