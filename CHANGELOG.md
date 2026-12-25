## [1.33.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.32.0...v1.33.0) (2026-12-25)

### Features

* **app:** Mission Control icon, install data and link preview ([3dc1ff3](https://github.com/thecaaz/daily-challenges-web/commit/3dc1ff306a66dfcdea930bcec991e9feb1016346))
* **dashboard:** head-to-head, a readable orbit map and a complete mission day ([8bcfa59](https://github.com/thecaaz/daily-challenges-web/commit/8bcfa59bb5b34d5d3a532698aed4783d84cd79f6))
* **dashboard:** social dial home page ([4e884cf](https://github.com/thecaaz/daily-challenges-web/commit/4e884cf80f68268e009d2c0fb9dca2162f02177d))
* Mission Control design ([3f25d2b](https://github.com/thecaaz/daily-challenges-web/commit/3f25d2b1c72297ee82c7def97245b3035ca50ec8))
* **player:** show the favorites player's flight path and a debrief ([f8633d4](https://github.com/thecaaz/daily-challenges-web/commit/f8633d4fa4e71206844d07ffc724abd437e1ded4))
* Refined design on every page ([515f333](https://github.com/thecaaz/daily-challenges-web/commit/515f33397d3fa431f3acfd5a350cfc343acb21c2))
* Refined theme and app shell for the whole app ([39d4ab9](https://github.com/thecaaz/daily-challenges-web/commit/39d4ab9508dfb46671c7669fb8f51940a9142448))
* **ui:** one console look on every page, and accessibility fixes ([fd3f2a5](https://github.com/thecaaz/daily-challenges-web/commit/fd3f2a5ee434cbed01bf42e9ab6dd2add7a70d67))

### Bug Fixes

* **dashboard:** do not list the same games twice in a row on phones ([74bbd0f](https://github.com/thecaaz/daily-challenges-web/commit/74bbd0fe15204559179b2d1f2e47814947567004))
* **frontend:** send the web app manifest with its proper type ([85ed6ab](https://github.com/thecaaz/daily-challenges-web/commit/85ed6ab849ec5a6e3134b39865c57d95616071e9))

## [1.32.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.31.1...v1.32.0) (2026-12-04)

### Features

* **admin:** audit password resets and user deletions in the database ([c21a698](https://github.com/thecaaz/daily-challenges-web/commit/c21a69802da408429960c6f7f703fabe9e96799a))
* **observability:** Daily Challenges dashboard ([30fbc57](https://github.com/thecaaz/daily-challenges-web/commit/30fbc57fe707b5dbc55b6528a64db31200cfafab))
* **observability:** Grafana, Prometheus, Loki and Tempo in docker-compose ([d708a1c](https://github.com/thecaaz/daily-challenges-web/commit/d708a1cf8958d809319d4c1c53e9b6049e195c6f))
* **observability:** health endpoints and OpenTelemetry logs, metrics and traces ([cfcc6a4](https://github.com/thecaaz/daily-challenges-web/commit/cfcc6a41a0b14d298a9218c4f367d8a6b7e6dc7a))
* **observability:** name query spans by operation and table, database panels ([279835d](https://github.com/thecaaz/daily-challenges-web/commit/279835d8783a70f154303aaeb00eb50447777eb4))

### Bug Fixes

* **api:** replace axios with a fetch-based client ([67c1ef4](https://github.com/thecaaz/daily-challenges-web/commit/67c1ef4fabe028c4ec5c15aac55f792cbfab85d0))
* **auth:** reject backslashes anywhere in login redirect targets ([452deb5](https://github.com/thecaaz/daily-challenges-web/commit/452deb5b78a2f320a7dc3c55a27e31a651a8fd38))
* **deps:** update MUI and the date pickers to 9 ([bbdf282](https://github.com/thecaaz/daily-challenges-web/commit/bbdf282a194559a5cc636cd2b5704a79ef116821)), closes [#146](https://github.com/thecaaz/daily-challenges-web/issues/146)
* **deps:** update MUI to 6 and the date pickers to 7 ([0396af2](https://github.com/thecaaz/daily-challenges-web/commit/0396af286ea52732e9ad3d22681da005fbdb7769)), closes [#146](https://github.com/thecaaz/daily-challenges-web/issues/146)
* **deps:** update MUI to 7 and the date pickers to 8 ([5d97ba7](https://github.com/thecaaz/daily-challenges-web/commit/5d97ba7684c6ed68b2950043a775653e3d849083)), closes [#146](https://github.com/thecaaz/daily-challenges-web/issues/146)
* **frontend:** resolve the backend per request instead of once at nginx startup ([7e5288d](https://github.com/thecaaz/daily-challenges-web/commit/7e5288de32917da111330dddb433305c84758777))
* **logs:** keep user ids, names and token ids out of log lines ([a807f8b](https://github.com/thecaaz/daily-challenges-web/commit/a807f8bd892a3ce849f68455f4628bc2abcf989e))
* **notifications:** show unread notifications in bold again on MUI 9 ([371d777](https://github.com/thecaaz/daily-challenges-web/commit/371d7779af94be597842d57ee9fe1db23a33a421))
* **observability:** hide submission and notification ids in traces ([62f0f4a](https://github.com/thecaaz/daily-challenges-web/commit/62f0f4acaefc721fe9b96caef3d68720727de179))
* **observability:** run the telemetry stack as the backend's uid ([fd33d03](https://github.com/thecaaz/daily-challenges-web/commit/fd33d0313e47be50d5adb54df42525b9f3cd6d22))
* **theme:** keep the button colour styles on MUI 9 ([f4de9e6](https://github.com/thecaaz/daily-challenges-web/commit/f4de9e60ea3779c452b63674baa19348080dfabf))
* **ui:** keep the spacing above the highscore cards on MUI 9 ([334c85c](https://github.com/thecaaz/daily-challenges-web/commit/334c85c20e3cd9533915982258499491e8ac5bed))

### Performance Improvements

* **observability:** turn off Grafana plugins the stack does not use ([b0ddaba](https://github.com/thecaaz/daily-challenges-web/commit/b0ddabaab33de06d0369cf66681d6867a355f5c1))

## [1.31.1](https://github.com/thecaaz/daily-challenges-web/compare/v1.31.0...v1.31.1) (2026-12-01)

### Bug Fixes

* **deps:** update ASP.NET Core and EF Core to 10.0.15 ([89616ec](https://github.com/thecaaz/daily-challenges-web/commit/89616ec6de7426ceff752c7fe8ff312f4f129137))
* **deps:** update BCrypt.Net-Next to 4.2.0 ([d346d76](https://github.com/thecaaz/daily-challenges-web/commit/d346d764fb59281a0fc009eb4bcdcd5ba09cd6ed))
* **deps:** update react-markdown to 10 and remark-gfm to 4 ([1a347dc](https://github.com/thecaaz/daily-challenges-web/commit/1a347dc52a634f5f5c097b29c8820057ee20cf70))

## [1.31.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.30.0...v1.31.0) (2026-12-01)


### Features

* show head-to-head records between players ([de575f7](https://github.com/thecaaz/daily-challenges-web/commit/de575f761ad105ca576c0dfe9c1a61231ac97f5e))


### Bug Fixes

* **frontend:** drop the redundant allowfullscreen on the game iframe ([bc9ad22](https://github.com/thecaaz/daily-challenges-web/commit/bc9ad22eb334b45e945bf5666c2948d90a883b24))
* **frontend:** fit the header on narrow screens ([448959e](https://github.com/thecaaz/daily-challenges-web/commit/448959e8af8637d1d9ada13f07d6a8e96eb168df))
* **frontend:** show "Page not found" for unknown URLs ([acb7480](https://github.com/thecaaz/daily-challenges-web/commit/acb7480087941e59a1a21b8eed4af1e27b931098))
* **frontend:** show the favorite button tooltip again ([dae239b](https://github.com/thecaaz/daily-challenges-web/commit/dae239bf6c887b8947bd3c0d89420c9b2a3b4ae1))
* hide today's scores from admins outside moderation ([5c5633c](https://github.com/thecaaz/daily-challenges-web/commit/5c5633cdf81ba84f2b1d4ac82d68da76ca5477d0))
* **middleware:** treat client-aborted requests as cancellations, not 500s ([472cd5e](https://github.com/thecaaz/daily-challenges-web/commit/472cd5eef19469ea098fae502459ace4f48c5ea1))


### Performance Improvements

* avoid a full table scan on the dashboard and needless loads ([67c2cff](https://github.com/thecaaz/daily-challenges-web/commit/67c2cff476a5e96a474b0b8e36674cdd85fb5a16))
* compact a mostly-free database at startup and cap the WAL file ([e8eb067](https://github.com/thecaaz/daily-challenges-web/commit/e8eb067f7d9a18659281e32e00807305dfd05724))
* empty the WAL at startup and hourly instead of per connection ([c25ea8d](https://github.com/thecaaz/daily-challenges-web/commit/c25ea8d8dda173b981205dc18942b9c413ee683b))
* gzip text responses in nginx ([cc23d7e](https://github.com/thecaaz/daily-challenges-web/commit/cc23d7ec58f7c63f15723a696eb462792e3ec672))
* let browsers cache screenshots and revalidate game images ([c8e1c82](https://github.com/thecaaz/daily-challenges-web/commit/c8e1c829ca3ef2fab3ffac16878889a2436e3152))
* load pages on demand instead of in one bundle ([0eeedfc](https://github.com/thecaaz/daily-challenges-web/commit/0eeedfc307f6b69b1f4bdeaa8505dee3f245dce3))
* load the changelog only when it is opened ([1ebf55b](https://github.com/thecaaz/daily-challenges-web/commit/1ebf55b42045e3f1a0fd4973e4a7b1de53a68e9e))
* pause notification polling while the tab is hidden ([f714a7d](https://github.com/thecaaz/daily-challenges-web/commit/f714a7dbdea6d46a3eaff12bfab70c56060d9716))
* rank each day's winner in memory without compiling expressions ([6aba024](https://github.com/thecaaz/daily-challenges-web/commit/6aba024cf6c329352a063d0055a09319821d6f0e))
* set the WAL size limit once per pooled connection ([cf0abda](https://github.com/thecaaz/daily-challenges-web/commit/cf0abdaf7b7c9169d016766cc4e8f49ee4d38219))
* show thumbnails instead of full screenshots in lists ([2d0fff3](https://github.com/thecaaz/daily-challenges-web/commit/2d0fff36b0f5456ccc937c5ae5429ea660fadad6))
* store submission screenshots in their own table ([cb27251](https://github.com/thecaaz/daily-challenges-web/commit/cb272513e1e2a7a8a2c66ec084a97e5b4be3205c))
* stream screenshots from the database instead of buffering them ([74b76a3](https://github.com/thecaaz/daily-challenges-web/commit/74b76a3584419ce22761e0ec9d639de4f4422de3))
* take the signed-in user from the refresh and login responses ([f5edb23](https://github.com/thecaaz/daily-challenges-web/commit/f5edb237cbe7e57829bf4c783a0fcc30fd9ec936))

## [1.30.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.29.0...v1.30.0) (2026-11-05)


### Features

* **extension:** release extension 0.5.0 ([16544b7](https://github.com/thecaaz/daily-challenges-web/commit/16544b7c3789a8bc805c00057ddc5c84acec777a))

## [1.29.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.28.2...v1.29.0) (2026-11-05)


### Features

* address full code-review findings ([3812117](https://github.com/thecaaz/daily-challenges-web/commit/3812117383d7b6697aeb78abd812c3d7fe5d505a))


### Bug Fixes

* make XP streak tests deterministic and run tests in CI ([0965f80](https://github.com/thecaaz/daily-challenges-web/commit/0965f80b4861e86400413926f91c7196cc178da7))

### [1.28.2](https://github.com/thecaaz/daily-challenges-web/compare/v1.28.1...v1.28.2) (2026-08-15)


### Bug Fixes

* swizz number formatting in tg ([a3f2f18](https://github.com/thecaaz/daily-challenges-web/commit/a3f2f18bde9448e3964c37788cb664eb2b0685d9))
* udpate extension ([f73b20f](https://github.com/thecaaz/daily-challenges-web/commit/f73b20f019680aa3e7505d70eccc3bfc128dd040))

### [1.28.1](https://github.com/thecaaz/daily-challenges-web/compare/v1.28.0...v1.28.1) (2026-08-12)


### Bug Fixes

* score being decimals on some machines, even though it should be a natural number ([934c0e1](https://github.com/thecaaz/daily-challenges-web/commit/934c0e1572ffd1c42af5985451f64cfef42f333d))


### Reverts

* Revert "ci: add gate job matching the CI Build required status check" ([55762f6](https://github.com/thecaaz/daily-challenges-web/commit/55762f6bb66f4e876a23520381e7d03708c4978a))

## [1.28.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.27.1...v1.28.0) (2026-08-06)


### Features

* **extension:** add BlindCut and MotionPath adapters ([d48c33a](https://github.com/thecaaz/daily-challenges-web/commit/d48c33a68440fee1fbaaca3caac2bf9140c73ba3))
* release extension 0.4.2 ([de29298](https://github.com/thecaaz/daily-challenges-web/commit/de2929850cc8a0505c9a377dc7ec03b0f97e59c8))

### [1.27.1](https://github.com/thecaaz/daily-challenges-web/compare/v1.27.0...v1.27.1) (2026-07-23)


### Bug Fixes

* **cutle:** access preciseRatio via injected script for extension compatibility ([adacc11](https://github.com/thecaaz/daily-challenges-web/commit/adacc113a812325157272dca0dd8b59b0fe2c549))

## [1.27.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.26.2...v1.27.0) (2026-07-22)


### Features

* introduce decimal score, get more accurate cutle score (2 decimals) ([22403b4](https://github.com/thecaaz/daily-challenges-web/commit/22403b4a1b37678e8374b9e4ff60209b58e7e585))

### [1.26.2](https://github.com/thecaaz/daily-challenges-web/compare/v1.26.1...v1.26.2) (2026-07-16)


### Bug Fixes

* submission unique index on userid gameid scoring day for race conditions ([05f78ad](https://github.com/thecaaz/daily-challenges-web/commit/05f78ad3c9298d800be0e96e9c7b8c30eae3ca33))

### [1.26.1](https://github.com/thecaaz/daily-challenges-web/compare/v1.26.0...v1.26.1) (2026-07-16)


### Bug Fixes

* disable submit button when it was already clicked ([116aeab](https://github.com/thecaaz/daily-challenges-web/commit/116aeabb0c097090ba864589569d83a8da440455))

## [1.26.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.25.0...v1.26.0) (2026-06-24)


### Features

* update extension for timeguessr update ([abd8e60](https://github.com/thecaaz/daily-challenges-web/commit/abd8e604e79936327b05758cdfaec7f5ca7d6e27))

## [1.25.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.24.2...v1.25.0) (2026-06-19)


### Features

* Add reset countdown timer to game detail page ([26e233d](https://github.com/thecaaz/daily-challenges-web/commit/26e233ddb9450d93e269ecf02a9191f7baed71e3))

### [1.24.2](https://github.com/thecaaz/daily-challenges-web/compare/v1.24.1...v1.24.2) (2026-06-18)


### Bug Fixes

* scoring logic being dependent on scoring days instead of subsequent days played ([2b822e4](https://github.com/thecaaz/daily-challenges-web/commit/2b822e438edbdd85ea6f735ec4fc318762a1f694))

### [1.24.1](https://github.com/thecaaz/daily-challenges-web/compare/v1.24.0...v1.24.1) (2026-05-13)


### Bug Fixes

* **dashboard:** use CreatedAt as tiebreaker in rank calculation ([d5a7b5f](https://github.com/thecaaz/daily-challenges-web/commit/d5a7b5f0db58470cd7b3b4b856f63246701e780f))

## [1.24.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.23.1...v1.24.0) (2026-05-11)


### Features

* add league management features including creation, joining, and invitations ([916b027](https://github.com/thecaaz/daily-challenges-web/commit/916b0273f6c82edf8b233360ffce327de60cb465))
* enhance RecentPlaysBar with onDayClick functionality and update LeagueGameCard to handle day selection ([9877933](https://github.com/thecaaz/daily-challenges-web/commit/9877933408a37d61fd9f1be5714582c2aea2914b))
* implement achievement system with user achievements tracking ([13b3d30](https://github.com/thecaaz/daily-challenges-web/commit/13b3d3061b7ed0a6424257b3e52ffe55a7b34b26))
* implement game summaries feature for leagues, including API and UI components ([0eb1e7e](https://github.com/thecaaz/daily-challenges-web/commit/0eb1e7ee3b8bbdeba76722f2f9d6cf09278cb409))
* **profile:** add score history visualization and ranking mode to user game stats ([d26d97b](https://github.com/thecaaz/daily-challenges-web/commit/d26d97b558a01b1de7e57e41451d35cc1de0c621))


### Bug Fixes

* league invite link not working ([6a94656](https://github.com/thecaaz/daily-challenges-web/commit/6a946564bfbeb88cee2259f5274a5a5cc50f60ce))

### [1.23.1](https://github.com/thecaaz/daily-challenges-web/compare/v1.23.0...v1.23.1) (2026-04-26)


### Bug Fixes

* normal play  missing maixmize button ([abedc4e](https://github.com/thecaaz/daily-challenges-web/commit/abedc4e8234d04c8f78fcd01586aed47c521003e))

## [1.23.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.22.2...v1.23.0) (2026-04-26)


### Features

* add fullscreen toggle functionality to game iframe ([d6a7a6f](https://github.com/thecaaz/daily-challenges-web/commit/d6a7a6f2820dbdf37f823386f9cf88d7fa64a033))
* **dashboard-play:** enhance UI with tooltips and icon buttons for navigation actions ([440329f](https://github.com/thecaaz/daily-challenges-web/commit/440329f7b77cbdcbb64e2e00c6058fab700cd45d))

### [1.22.2](https://github.com/thecaaz/daily-challenges-web/compare/v1.22.1...v1.22.2) (2026-04-26)


### Bug Fixes

* update game submission logic to use correct scoring day for validation ([5a9f9cc](https://github.com/thecaaz/daily-challenges-web/commit/5a9f9cc1eba5da1c95edf85428d7ce2c8a79240b))

### [1.22.1](https://github.com/thecaaz/daily-challenges-web/compare/v1.22.0...v1.22.1) (2026-04-23)


### Bug Fixes

* incorrect navigation after score submission (remove date parameter) ([de6db13](https://github.com/thecaaz/daily-challenges-web/commit/de6db131fa1eade55d8411935a2f8ba25c7cff87))

## [1.22.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.21.2...v1.22.0) (2026-04-22)


### Features

* enforce screenshot requirement and validate file type and size in submission process (client side) ([f10b327](https://github.com/thecaaz/daily-challenges-web/commit/f10b327f22ffc3734fd268a751e66eb88ad7e2ce))
* make screenshot fields non-nullable and enforce validation in submission process ([f82e2b9](https://github.com/thecaaz/daily-challenges-web/commit/f82e2b9dd493ea6c11b131910545904bd61ec790))

### [1.21.2](https://github.com/thecaaz/daily-challenges-web/compare/v1.21.1...v1.21.2) (2026-04-20)


### Bug Fixes

* favorit toggle to always update pending games on dashboard ([60bb0c8](https://github.com/thecaaz/daily-challenges-web/commit/60bb0c870d9ba05159ba745c7b9d3cb17f930107))

### [1.21.1](https://github.com/thecaaz/daily-challenges-web/compare/v1.21.0...v1.21.1) (2026-04-18)


### Bug Fixes

* load pending favorites on dashboard on load ([3f7a260](https://github.com/thecaaz/daily-challenges-web/commit/3f7a260789825939d9c20f3a2a96a4e5bb15051c))

## [1.21.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.20.0...v1.21.0) (2026-04-18)


### Features

* add image compression utility and integrate with image upload hooks ([164823e](https://github.com/thecaaz/daily-challenges-web/commit/164823e64cfcd3c3d4b8463b4451775b935c4263))

## [1.20.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.19.7...v1.20.0) (2026-04-15)


### Features

* update extension to support cutle ([799cc47](https://github.com/thecaaz/daily-challenges-web/commit/799cc4715e9124800741320c5a8fcc9a46922f11))

### [1.19.7](https://github.com/thecaaz/daily-challenges-web/compare/v1.19.6...v1.19.7) (2026-04-15)


### Bug Fixes

* dashboar url having test in it ([94db237](https://github.com/thecaaz/daily-challenges-web/commit/94db2370cb4020d20014b611905bb20eb4f7d554))

### [1.19.6](https://github.com/thecaaz/daily-challenges-web/compare/v1.19.5...v1.19.6) (2026-04-15)


### Bug Fixes

* nginx ([6593547](https://github.com/thecaaz/daily-challenges-web/commit/659354795497ae7317c0fe87e5477d05daa4b41a))

### [1.19.5](https://github.com/thecaaz/daily-challenges-web/compare/v1.19.4...v1.19.5) (2026-04-15)


### Bug Fixes

* broken link on extension page ([5cee9ea](https://github.com/thecaaz/daily-challenges-web/commit/5cee9eaf50fccd7b85229bc3eca820c19d5bfbf3))

### [1.19.4](https://github.com/thecaaz/daily-challenges-web/compare/v1.19.3...v1.19.4) (2026-04-15)


### Bug Fixes

* another try of getting auto update to work ([02a7ccc](https://github.com/thecaaz/daily-challenges-web/commit/02a7ccc289259b7e92fd540d2ae9e540439a41e7))

### [1.19.3](https://github.com/thecaaz/daily-challenges-web/compare/v1.19.2...v1.19.3) (2026-04-15)


### Bug Fixes

* update download links to point to Nextcloud ([17daed7](https://github.com/thecaaz/daily-challenges-web/commit/17daed7a787d76622e2dd6d42d296ec7de4f091e))

### [1.19.2](https://github.com/thecaaz/daily-challenges-web/compare/v1.19.1...v1.19.2) (2026-04-14)


### Bug Fixes

* scoring day bug ([da17285](https://github.com/thecaaz/daily-challenges-web/commit/da17285f88e4f21bc42056af7b4b6da98efae9bc))

### [1.19.1](https://github.com/thecaaz/daily-challenges-web/compare/v1.19.0...v1.19.1) (2026-04-14)


### Bug Fixes

* deduplicate names in recent played ([918de81](https://github.com/thecaaz/daily-challenges-web/commit/918de810252c765a14cb4bac2b7875c297f75dc9))

## [1.19.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.18.0...v1.19.0) (2026-04-14)


### Features

* implement JWT authentication with refresh token support and update related services ([92a2c51](https://github.com/thecaaz/daily-challenges-web/commit/92a2c513d26b471cf12b53d6e132848400c04c6f))


### Bug Fixes

* bug with timezones ([cdf3a7c](https://github.com/thecaaz/daily-challenges-web/commit/cdf3a7c80b44e041bd9f771d96fe750202345eb3))

## [1.18.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.17.1...v1.18.0) (2026-04-12)


### Features

* enhance dashboard with XP tracking and user ranks display ([6146fe1](https://github.com/thecaaz/daily-challenges-web/commit/6146fe146f57205b7bee9948c3fe65269e352809))
* implement friends system ([2738f9a](https://github.com/thecaaz/daily-challenges-web/commit/2738f9a14fe0b3b0996e5ab124b2757891577732))
* navigate to friends on friend request notification click ([c45b555](https://github.com/thecaaz/daily-challenges-web/commit/c45b5559aaf18d48df13f8b7da2aad97ea38e18a))
* update dashboard routes and enhance layout for responsiveness ([0a5b69d](https://github.com/thecaaz/daily-challenges-web/commit/0a5b69d2205a6bf144761befae556df69c3e14ff))
* update routing for dashboard and games, enhance image handling in dashboard components ([e72b505](https://github.com/thecaaz/daily-challenges-web/commit/e72b505a824b38410174f2d499629f584e95f2ee))

### [1.17.1](https://github.com/thecaaz/daily-challenges-web/compare/v1.17.0...v1.17.1) (2026-04-11)


### Bug Fixes

* show if extension is already installed ([c36f770](https://github.com/thecaaz/daily-challenges-web/commit/c36f77072a7665eda04d2fae7797ad71fa87ee0f))

## [1.17.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.16.0...v1.17.0) (2026-04-11)


### Features

* add Extension page and integrate into navigation ([1d3fa63](https://github.com/thecaaz/daily-challenges-web/commit/1d3fa6314526cf51579c231176f0073be6a68d33))
* release extension ([5063e8a](https://github.com/thecaaz/daily-challenges-web/commit/5063e8a3a27effcd57ec07a197f8b3b1637914e9))

## [1.16.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.15.0...v1.16.0) (2026-04-10)


### Features

* add favorites ([e858b30](https://github.com/thecaaz/daily-challenges-web/commit/e858b303cba843d9a491f0f774a591729605f2c5))
* add initial implementation of ScoreBridge PoC extension with background and content scripts, README, and test harness ([c7ef9a2](https://github.com/thecaaz/daily-challenges-web/commit/c7ef9a20c5d7d8b785d37fc525244e7e77747da1))
* add navigation drawer to GameBar component ([1c17301](https://github.com/thecaaz/daily-challenges-web/commit/1c173018acb0802adff27d28bc2c3097d3362dd2))
* change play button to navigate to play site ([910e38b](https://github.com/thecaaz/daily-challenges-web/commit/910e38b5fc2013e8ab995331bc5bf13499a477a3))
* dashboard ([0d279f1](https://github.com/thecaaz/daily-challenges-web/commit/0d279f14be233e87a64d4169bb9b8c6d81722608))
* dashboard play area ([9b80aa6](https://github.com/thecaaz/daily-challenges-web/commit/9b80aa6b6acf5a1f500c7770832425d3af295cb3))
* **docs:** add ScoreBridge extension plans for score bridging and screenshot capture ([9bbe686](https://github.com/thecaaz/daily-challenges-web/commit/9bbe686318965b95cf8cba295c830db798630124))
* **docs:** add ScoreBridge Iframe Screenshot Capture PoC plan and remove old PoC plan ([fec377a](https://github.com/thecaaz/daily-challenges-web/commit/fec377a1add9df3773fad3d9a9f6b2304c978855))
* **docs:** add ScoreBridge PoC plan and remove screenshot capture plan ([e1d44dd](https://github.com/thecaaz/daily-challenges-web/commit/e1d44ddb8f56cd566d965c95d7a6a367d15561e0))
* enhance iframe capture functionality with fullscreen overlay and improved state management ([579dfd6](https://github.com/thecaaz/daily-challenges-web/commit/579dfd6d3a37d6426896215a15d5531c2ad68596))
* **ideas:** expand speculation section ([ddd83ea](https://github.com/thecaaz/daily-challenges-web/commit/ddd83eae19b0faba37027c7315045be29906056d))
* implement onInit hook for TimeGuessr adapter to handle initialization ([01726b5](https://github.com/thecaaz/daily-challenges-web/commit/01726b50278cd6e6d992239cb32744185bcca34f))
* implement visible-tab capture functionality and enhance canvas capture methods ([b14a888](https://github.com/thecaaz/daily-challenges-web/commit/b14a8889e03c70c55fc9ca45ed4dac80aa2ca2da))
* show extension icon next to games that are supported by the extension, if it is installed ([40ad175](https://github.com/thecaaz/daily-challenges-web/commit/40ad175f4b76cf11fa88be6805e0971ca5fae0e8))
* use new extension to get score ands prefill submit form ([baff990](https://github.com/thecaaz/daily-challenges-web/commit/baff99097f6f206d124ca7a2512419e0f79073f6))


### Bug Fixes

* set cookie to secure for non develpoment environments ([6a7f747](https://github.com/thecaaz/daily-challenges-web/commit/6a7f747428f9405b60565772b7f1138ea27ccfc9))
* update selector for iframe capture request in test harness ([f4894eb](https://github.com/thecaaz/daily-challenges-web/commit/f4894eb483faa1a9d0267239779e9198bc58cdd1))

## [1.15.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.14.3...v1.15.0) (2026-04-03)


### Features

* **games:** enhance game card by showing if score is submitted already ([955de08](https://github.com/thecaaz/daily-challenges-web/commit/955de08dbd52710288fff54909a791707093ae98))

### [1.14.3](https://github.com/thecaaz/daily-challenges-web/compare/v1.14.2...v1.14.3) (2026-04-03)


### Bug Fixes

* **profile:** add best submission as a link ([21c6751](https://github.com/thecaaz/daily-challenges-web/commit/21c6751e071297e9c991aafac3e07927124dbaeb))

### [1.14.2](https://github.com/thecaaz/daily-challenges-web/compare/v1.14.1...v1.14.2) (2026-04-02)


### Bug Fixes

* **profile:** rename highestScore to best for clarity in UserGameStatCard ([c87231a](https://github.com/thecaaz/daily-challenges-web/commit/c87231ae17068fc589a8059340c1caab0a50a1d0))

### [1.14.1](https://github.com/thecaaz/daily-challenges-web/compare/v1.14.0...v1.14.1) (2026-04-02)


### Bug Fixes

* numerical values to be unformly formatted ([c9918d4](https://github.com/thecaaz/daily-challenges-web/commit/c9918d4ee45b983d0671e9acffe5161693ac4328))
* **profile:** update game statistics to include MaxScore and MinScore for accurate ranking ([3afa7fe](https://github.com/thecaaz/daily-challenges-web/commit/3afa7fe078ed1c5d5fab43bf19c9f7bd4e08e0d9))
* **profile:** update LastSubmissionAt and ensure TopGames is always initialized ([1cc0424](https://github.com/thecaaz/daily-challenges-web/commit/1cc0424590487cc1ff30afc28bc782f41656436f))

## [1.14.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.13.0...v1.14.0) (2026-04-02)


### Features

* **profile:** add user profile page with header and top games list ([fc6dfe4](https://github.com/thecaaz/daily-challenges-web/commit/fc6dfe44bbc7c9cef65e10ae23a251ce5df8749c))
* **profile:** enhance user links in various components for better navigation ([e2289d6](https://github.com/thecaaz/daily-challenges-web/commit/e2289d6cb0d675e46ee7d52388923ed86f909d45))
* **profile:** implement user profile retrieval and statistics ([68e5e51](https://github.com/thecaaz/daily-challenges-web/commit/68e5e51b56ce653ba7ba6416acbd9849f70a9b3d))


### Bug Fixes

* **profile:** fix efcore query ([34b85d9](https://github.com/thecaaz/daily-challenges-web/commit/34b85d9f513af0a9850d67fea7df02c4b5cfd7fc))
* **profile:** format highest score and update XP display in user profile ([3ca5c97](https://github.com/thecaaz/daily-challenges-web/commit/3ca5c97f21a4d84a0a46794cb73f67cc2a8c585d))
* **styles:** enhance native input styles for light mode ([bb5910f](https://github.com/thecaaz/daily-challenges-web/commit/bb5910f13d3eee0ad4fdbce4d8fbd65fd25c6530))

## [1.13.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.12.0...v1.13.0) (2026-04-02)


### Features

* **games:** implement variable scoring system (highest,lowest) ([cea173c](https://github.com/thecaaz/daily-challenges-web/commit/cea173c9500462f0058438b9b156d8d546ac398e))


### Bug Fixes

* **admin-page:** add missing description field to game creation ([f6a8457](https://github.com/thecaaz/daily-challenges-web/commit/f6a8457d47b3fa4baf664393ab43af462a9fc727))
* **textboxes:** dark mode ugly display ([33c13a3](https://github.com/thecaaz/daily-challenges-web/commit/33c13a3f04db0da642fdd9961becc791a28722d9))

## [1.12.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.11.3...v1.12.0) (2026-04-01)


### Features

* **games:** add description to games ([09616cd](https://github.com/thecaaz/daily-challenges-web/commit/09616cd871b03c9c6b50347baeb2dbe3baf097e7))

### [1.11.3](https://github.com/thecaaz/daily-challenges-web/compare/v1.11.2...v1.11.3) (2026-04-01)


### Bug Fixes

* **DatePicker:** replace dropdown with date picker component and integrate date selection ([3dffe1f](https://github.com/thecaaz/daily-challenges-web/commit/3dffe1f7e415db33e3c6f22a88821c1baf0efe1c))
* **favicon:** add missing favicon ([268bfd9](https://github.com/thecaaz/daily-challenges-web/commit/268bfd95f84867f79812b53f88e140be428cf0f5))

### [1.11.2](https://github.com/thecaaz/daily-challenges-web/compare/v1.11.1...v1.11.2) (2026-04-01)


### Bug Fixes

* **GameHighscore:** simplify conditional rendering for hidden scores and highscores display ([f493e85](https://github.com/thecaaz/daily-challenges-web/commit/f493e858d88f255ec1b3067dc6f9c982f3fc93a7))

### [1.11.1](https://github.com/thecaaz/daily-challenges-web/compare/v1.11.0...v1.11.1) (2026-04-01)


### Bug Fixes

* **xp-bar:** xp-bar visible in dark mode ([3a0b107](https://github.com/thecaaz/daily-challenges-web/commit/3a0b10707d2c874d617f67f40d7264842665a449))

## [1.11.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.10.0...v1.11.0) (2026-04-01)


### Features

* implement changelog fetching and caching in InfoController ([f673465](https://github.com/thecaaz/daily-challenges-web/commit/f673465fc878d849ef12b3d726a3220f03bcd2b9))

## [1.10.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.9.0...v1.10.0) (2026-04-01)


### Features

* add changelog modal and version badge to display application version and changelog ([5e5730c](https://github.com/thecaaz/daily-challenges-web/commit/5e5730cdf3a62b4db7e8e2d15aee6b32bcdb81da))

## [1.9.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.8.3...v1.9.0) (2026-04-01)


### Features

* enhance styling for level display in GameBar component ([5c8cb14](https://github.com/thecaaz/daily-challenges-web/commit/5c8cb1403dd6a5569945134125507a2ee378131c))
* implement dark mode support with theme toggle and styling adjustments ([8b94624](https://github.com/thecaaz/daily-challenges-web/commit/8b946243749c3fcdaa006968371e70bf01a42e79))


### Bug Fixes

* disabled buttons not readable in dark mode ([d8aefe0](https://github.com/thecaaz/daily-challenges-web/commit/d8aefe0dc7b9e8236793932fa8e91aa83112f878))
* enhance dark mode styling for Menu and MenuItem components ([cd30ed7](https://github.com/thecaaz/daily-challenges-web/commit/cd30ed73d14e323272773a308df936a80476d89e))
* improve layout of GameHeader component for better readability ([154445f](https://github.com/thecaaz/daily-challenges-web/commit/154445f0ed1f7c2e4d73465265d9d09ac8644fb4))

### [1.8.3](https://github.com/thecaaz/daily-challenges-web/compare/v1.8.2...v1.8.3) (2026-04-01)


### Bug Fixes

* correct typo in "today's" to "todays" in various components and tests ([0c020ff](https://github.com/thecaaz/daily-challenges-web/commit/0c020ffee8b015887069ed60602d894a21b0913f))

### [1.8.2](https://github.com/thecaaz/daily-challenges-web/compare/v1.8.1...v1.8.2) (2026-04-01)


### Bug Fixes

* correct typo in header text and update ideas for new features ([c73ed04](https://github.com/thecaaz/daily-challenges-web/commit/c73ed04dda584d054cba2792fa68161ca75d6579))

### [1.8.1](https://github.com/thecaaz/daily-challenges-web/compare/v1.8.0...v1.8.1) (2026-04-01)


### Bug Fixes

* add delete notification functionality and corresponding API integration ([e540d69](https://github.com/thecaaz/daily-challenges-web/commit/e540d697ddc32b6e0fd9a4484cd4c4930e214cfc))

## [1.8.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.7.0...v1.8.0) (2026-03-31)


### Features

* enhance submission comparison feature with conditional button rendering ([edb7aae](https://github.com/thecaaz/daily-challenges-web/commit/edb7aaed0380bcaf41db1f496f7caca9b8d78af1))
* implement submission comparison feature with pan and zoom functionality ([daaed6d](https://github.com/thecaaz/daily-challenges-web/commit/daaed6d1b5bce57c86e06d2b3559deb130b72607))

## [1.7.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.6.0...v1.7.0) (2026-03-31)


### Features

* add notifications and scoring day results functionality ([e9b87cc](https://github.com/thecaaz/daily-challenges-web/commit/e9b87ccc2b9699aa5fd1d22eea88f7351d34a037))

## [1.6.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.5.3...v1.6.0) (2026-03-31)


### Features

* add confirmation dialog for non-numeric score submission in Submit component ([526e720](https://github.com/thecaaz/daily-challenges-web/commit/526e720551b4ee28697da663eba1109c84dae37b))
* add ConfirmDialog component and useConfirm hook for confirmation dialogs ([0e2e909](https://github.com/thecaaz/daily-challenges-web/commit/0e2e909d60cfddb90241c4a2074693818aeaea96))
* add PromptDialog component and usePrompt hook for custom prompt functionality ([6f75f54](https://github.com/thecaaz/daily-challenges-web/commit/6f75f54397f34c9f4134c4fee5020de649a69889))

### [1.5.3](https://github.com/thecaaz/daily-challenges-web/compare/v1.5.2...v1.5.3) (2026-03-31)


### Bug Fixes

* ui-tests ([b34ff5d](https://github.com/thecaaz/daily-challenges-web/commit/b34ff5df0ae0cc0db66a97e3313fd02a55230bf9))

### [1.5.2](https://github.com/thecaaz/daily-challenges-web/compare/v1.5.1...v1.5.2) (2026-03-31)


### Bug Fixes

* update GitHub Actions and Docker configurations ([8b743b5](https://github.com/thecaaz/daily-challenges-web/commit/8b743b502fe23f0f4377a2afb30563193dfa2e39))

### [1.5.1](https://github.com/thecaaz/daily-challenges-web/compare/v1.5.0...v1.5.1) (2026-03-31)


### Bug Fixes

* docker tag not matching release build tag ([048994e](https://github.com/thecaaz/daily-challenges-web/commit/048994e228616e3b9b1c624cd046a123741769e8))

## [1.5.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.4.1...v1.5.0) (2026-03-31)


### Features

* show users who have already submitted as core for the current scoring day ([4614527](https://github.com/thecaaz/daily-challenges-web/commit/46145271f22985eaa8c5f02f8a360832123c8687))

### [1.4.1](https://github.com/thecaaz/daily-challenges-web/compare/v1.4.0...v1.4.1) (2026-03-31)


### Bug Fixes

* fix image upload button to use the button component ([a93c5fd](https://github.com/thecaaz/daily-challenges-web/commit/a93c5fdde8c1c59e0f983000882bc4a7587e91e9))

## [1.4.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.3.0...v1.4.0) (2026-03-31)


### Features

* add Docker build and push steps to release workflow ([7f0aed3](https://github.com/thecaaz/daily-challenges-web/commit/7f0aed3b19b9977d33d35efd0b519ba0adccacae))

## [1.3.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.2.0...v1.3.0) (2026-03-31)


### Features

* implement user password management and deletion in Admin panel ([f5a71a9](https://github.com/thecaaz/daily-challenges-web/commit/f5a71a9e7a87f7e6ab18038f5ae36621e8c7ba55))

## [1.2.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.1.0...v1.2.0) (2026-03-31)


### Features

* add formatNumber utility and update score display in SubmissionCard and SubmissionDetail components ([c01eb9c](https://github.com/thecaaz/daily-challenges-web/commit/c01eb9cec58f0c26d975a2dd52673157f91c5b39))
* rework game submissions header with new layout and styles ([2c557fd](https://github.com/thecaaz/daily-challenges-web/commit/2c557fd7530371f0f2bec82740cc38921fe70c4c))

## [1.1.0](https://github.com/thecaaz/daily-challenges-web/compare/v1.0.1...v1.1.0) (2026-03-30)


### Features

* add rank property to SubmissionDto and implement ranking logic in services ([4f559cc](https://github.com/thecaaz/daily-challenges-web/commit/4f559ccc134cdf4500a98daeca3cc0db26cff029))
* implement AppButton component and update button usage across pages ([abcdefc](https://github.com/thecaaz/daily-challenges-web/commit/abcdefc34881cc1a0aec90d11dd94762f6ec1b4a))
* replace anchor tags with AppButton components for game links ([55a4795](https://github.com/thecaaz/daily-challenges-web/commit/55a4795df46c33a000d8afc717389df78bf9ab2e))
* styling update ([6c7c87a](https://github.com/thecaaz/daily-challenges-web/commit/6c7c87a9a6c073e08405f7f4d4a0e6139280b613))

### [1.0.1](https://github.com/thecaaz/daily-challenges-web/compare/v1.0.0...v1.0.1) (2026-03-30)


### Bug Fixes

* test release.yml ([b3dfe3f](https://github.com/thecaaz/daily-challenges-web/commit/b3dfe3f93a6fd113f0fbeb2d4ed328cba5460578))

## 1.0.0 (2026-03-30)


### Features

* accept clipboard screenshots on Submit page with preview ([7878c58](https://github.com/thecaaz/daily-challenges-web/commit/7878c58ddaf80bd9f4909f45ea90787b284cfb6a))
* Add analyze backend prompt to enforce service-class logic and improve code clarity ([b172966](https://github.com/thecaaz/daily-challenges-web/commit/b172966602227fe865ee88fc8b4fd8016aa78fb9))
* add conventional-changelog-conventionalcommits dependency ([a35892d](https://github.com/thecaaz/daily-challenges-web/commit/a35892d9a509bf2e49d230d174d2c1e6a0acc8fc))
* add Copilot and automated coding agent policy to repository ([317509a](https://github.com/thecaaz/daily-challenges-web/commit/317509ad8ef5312cd31eedf2b611f4230167f7c9))
* add E2E test for admin editing and deleting a game via admin UI ([0272ba2](https://github.com/thecaaz/daily-challenges-web/commit/0272ba287996463182dbbb61c251416a0b18ff21))
* add E2E test for admin editing and deleting a submission via admin UI ([1d5417d](https://github.com/thecaaz/daily-challenges-web/commit/1d5417d1c8bde96d66584c8ab0d0460bace0e255))
* add E2E test for admin score submission and visibility ([be755b7](https://github.com/thecaaz/daily-challenges-web/commit/be755b793285549d3d15c4057afea075ad50ad5c))
* add E2E test for admin viewing unfiltered submissions in the admin UI ([9dafda7](https://github.com/thecaaz/daily-challenges-web/commit/9dafda777de9ef323ce7fa46b892e0fd036a5a57))
* add E2E test for duplicate submission attempt and enhance timeout for game creation ([401c9dd](https://github.com/thecaaz/daily-challenges-web/commit/401c9dd9635b4ad8ce497cff837b20aefb2be852))
* add E2E test for normal user access restrictions and redirection (wip still fails) ([6f14ea8](https://github.com/thecaaz/daily-challenges-web/commit/6f14ea8958b6a787910a92d277cab5d6f1ed5751))
* add E2E test for pagination and available dates in submissions UI ([d76076a](https://github.com/thecaaz/daily-challenges-web/commit/d76076ad843aae1c68c62ef538de0ebdc89242d0))
* add E2E test for user registration and admin page access with Playwright ([ad481af](https://github.com/thecaaz/daily-challenges-web/commit/ad481afa0055f8e028ddc316101486a7a4d6c26f))
* add E2E test to verify admin cannot see todays scores without submission ([31cb9fa](https://github.com/thecaaz/daily-challenges-web/commit/31cb9fa1010e3b631b4eec6bc8286244b6b49565))
* add E2E tests for game creation and submission with image attachment ([cc0d00e](https://github.com/thecaaz/daily-challenges-web/commit/cc0d00e78a62c7564ee375e6eaf318a101792d28))
* add E2E tests for highscore display and personal highscores, enhance game creation flow ([1ce7741](https://github.com/thecaaz/daily-challenges-web/commit/1ce7741eb318a7e7b801d7d418e598b75adbc234))
* add E2E tests for score submission detail navigation and utility functions ([6275158](https://github.com/thecaaz/daily-challenges-web/commit/62751586966ff453dec54abbee1a65f015eaf174))
* add endpoint to fetch available dates for a game and update related services and tests ([c71a4f6](https://github.com/thecaaz/daily-challenges-web/commit/c71a4f652951c9a8a25f818bda6f3c02049fdf1c))
* add game url to games ([00f1670](https://github.com/thecaaz/daily-challenges-web/commit/00f16702df65d67326f2a856df62c1f580eec7ee))
* add GetByGameFilteredAsync method for paginated and filtered submissions ([c395b95](https://github.com/thecaaz/daily-challenges-web/commit/c395b9558bbe822c9ff887f49fbfccfb91a42fc3))
* add initial E2E test setup with Playwright, including configuration and example test ([d10e7fb](https://github.com/thecaaz/daily-challenges-web/commit/d10e7fb27d918cf823c7f6d4eea125db4b754d5d))
* Add methods to retrieve top submissions by score and winners for multiple scoring days ([e5a24cf](https://github.com/thecaaz/daily-challenges-web/commit/e5a24cf6a49f07257024fb4d138b20c34b9663a9))
* add prompt for ensuring Playwright e2e tests pass with guidelines for diagnosis and fixes ([f55e54f](https://github.com/thecaaz/daily-challenges-web/commit/f55e54f2a53b418be6cb758fe00d809f544a13ec))
* add ScoreValue to Submission model and update related mappings and migrations ([2dee03b](https://github.com/thecaaz/daily-challenges-web/commit/2dee03b74c52e3ba285cec25a2de73ae00df20c9))
* add scoring day functionality and winner indication in submissions ([7ce1c3e](https://github.com/thecaaz/daily-challenges-web/commit/7ce1c3e67c16988bd6adfa83686d7238808d7db8))
* add ScoringDay to Submission model and implement backfill service for existing records ([f24d1aa](https://github.com/thecaaz/daily-challenges-web/commit/f24d1aa6078301c59d9922c9495e57bb977f797f))
* add timezones and finish time for games ([0baaf34](https://github.com/thecaaz/daily-challenges-web/commit/0baaf34083162666e1e8e4ee1a415322091e0127))
* Add user management functionality for admin with user listing and XP adjustment ([23c9515](https://github.com/thecaaz/daily-challenges-web/commit/23c9515faaac2ab236ec2de7238dc4cc76f45b47))
* add video recording support for Playwright tests and improve admin score submission tests ([ce61a18](https://github.com/thecaaz/daily-challenges-web/commit/ce61a189975f520a1176de4941c7ea8e23543844))
* add wait for SPA update after game creation in E2E tests ([b73d4b1](https://github.com/thecaaz/daily-challenges-web/commit/b73d4b1ffa779c24eea9fc902152bb146ec702b0))
* Add XP event management for users with export functionality ([be27cae](https://github.com/thecaaz/daily-challenges-web/commit/be27cae3d84f7bd4b7f7f2a2e92f7a62ca794b2c))
* **backend:** add per-game reset time/timezone (migration) ([b03aa23](https://github.com/thecaaz/daily-challenges-web/commit/b03aa237414cd1df704358f5d2b51d5a92ffd4f5))
* **backend:** implement game overview endpoint with error handling and DTOs ([fb941b1](https://github.com/thecaaz/daily-challenges-web/commit/fb941b194d3fb3ce75a31ec802a11f1b97b100ad))
* **backend:** recreate AddGameImageBlob migration via dotnet ef ([f6307aa](https://github.com/thecaaz/daily-challenges-web/commit/f6307aac308242d39c2812d91cef390ac5d0857b))
* **backend:** store game images as blobs + add image endpoint (migration) ([ee38a62](https://github.com/thecaaz/daily-challenges-web/commit/ee38a62826fdbb5d9325f699bc1f542e51883116))
* enhance E2E test to assert image visibility for created game ([9298a2d](https://github.com/thecaaz/daily-challenges-web/commit/9298a2d7c9a18f1f7294f44bb94dde8e98ca7bea))
* enhance frontend startup process in PowerShell script to support npm.cmd fallback ([745816f](https://github.com/thecaaz/daily-challenges-web/commit/745816f5fe73bdfb0a27b128d66c7243998ddc67))
* enhance game creation tests with unique game names using UUID ([51438ce](https://github.com/thecaaz/daily-challenges-web/commit/51438ce5a88f00d75435be7271b6f95a7a175a12))
* enhance navigation by preserving query parameters in submission links ([77aa795](https://github.com/thecaaz/daily-challenges-web/commit/77aa795750a801615fafcd2f14e736a2df910a0a))
* Enhance user administration with CSV export functionality for XP events and improve scoring day handling ([e50706b](https://github.com/thecaaz/daily-challenges-web/commit/e50706b781b0ca88b8563998ec8f50fe6e52ba61))
* Enhance XP system to handle same-day submissions and level-up notifications ([05cdfc6](https://github.com/thecaaz/daily-challenges-web/commit/05cdfc607c03efaf69f55e8817602991fc34b7f2))
* **frontend, backend:** add lightweight check for user submissions in game details ([22e609e](https://github.com/thecaaz/daily-challenges-web/commit/22e609e9aada5d15af5be4e5d567b2bf40394951))
* **frontend, backend:** implement game retrieval with 404 handling across multiple components ([1387c25](https://github.com/thecaaz/daily-challenges-web/commit/1387c253a191cdce8a6c2624dab6083dfaf06c56))
* **frontend:** extract getApiRoot helper and use Snackbar for auth errors ([934a4ab](https://github.com/thecaaz/daily-challenges-web/commit/934a4ab62b55607c1654ead4e9752b3711128466))
* **frontend:** optimize data fetching in GameSubmissions component ([1479aa2](https://github.com/thecaaz/daily-challenges-web/commit/1479aa2949764f1aaa2593423f0443c167f34ce2))
* Implement admin user service with user management and XP adjustment functionality ([57ca041](https://github.com/thecaaz/daily-challenges-web/commit/57ca04179dc841272446927b36d2605c0243bdda))
* implement global setup for E2E tests with user registration and database management ([11e5e1f](https://github.com/thecaaz/daily-challenges-web/commit/11e5e1fc6119e02c02613e18401474674b62508b))
* implement in-flight GET request deduplication to optimize network usage ([afa4144](https://github.com/thecaaz/daily-challenges-web/commit/afa4144c7a62ae9882558b0b69624a96beb4d31f))
* implement parseUtcDate utility and update date handling in Submission components ([c4ce73b](https://github.com/thecaaz/daily-challenges-web/commit/c4ce73b9473064ea2ee3de0d63e1989b50de4fb4))
* Implement user submission checker and score parsing utilities for improved submission handling ([8065c0a](https://github.com/thecaaz/daily-challenges-web/commit/8065c0a34e0ec1a5cbdd578ce776c742161a17d2))
* Implement XP and leveling system ([fe1c1d7](https://github.com/thecaaz/daily-challenges-web/commit/fe1c1d715e0faea6388e8e0a4b004342f90be297))
* improve game creation response handling in admin score submission test ([acfb49d](https://github.com/thecaaz/daily-challenges-web/commit/acfb49db98159000efb71abf512268581f569791))
* make header logo/title link to homepage ([9126762](https://github.com/thecaaz/daily-challenges-web/commit/9126762409ca2b67e678486de3de5c23a53fb4dd))
* refactor authentication in E2E tests to use centralized login functions ([a1a9b20](https://github.com/thecaaz/daily-challenges-web/commit/a1a9b205b0092433a20b6d98d382bbf6dd919e14))
* refactor submission fetching logic and add date change handling ([67d6618](https://github.com/thecaaz/daily-challenges-web/commit/67d6618bf0e28d5dadf8dfdd0d6af71b42376074))
* Rename title to name in UI tests prompt and add new plan-feature prompt ([80af72a](https://github.com/thecaaz/daily-challenges-web/commit/80af72af28ab671e5e6bb4ac9dd40f82d773adeb))
* scaffold service layer (Auth, Game, Submission) and refactor controllers ([f9794d0](https://github.com/thecaaz/daily-challenges-web/commit/f9794d0e07a508623ed2280eb6e3bdf2e1e8c5b6))
* server-driven scoringDay + file validator; frontend fixes ([418d236](https://github.com/thecaaz/daily-challenges-web/commit/418d236bdb30a6eee8b061c2afa96f37008ba2df))
* simplify admin role verification in login function by directly checking isAdmin from login response ([dbd3939](https://github.com/thecaaz/daily-challenges-web/commit/dbd393973518b7550dd064b0faf2cc23a7d1e482))
* submission detail page + backend GET submission endpoint; add zoom/pan viewer ([b1f313a](https://github.com/thecaaz/daily-challenges-web/commit/b1f313a0b0303bb1da7003e734e520fcfbfa4a3f))
* **submissions:** skip fetching submissions when user hasn't submitted and no scoringDay selected ([b3e669e](https://github.com/thecaaz/daily-challenges-web/commit/b3e669ea07c4342af145ea36b507ff341a1c135a))
* **tests:** enhance createGame function and update admin game creation test for better response handling ([6fa68c9](https://github.com/thecaaz/daily-challenges-web/commit/6fa68c9d6ea48ab9eb39cc54a2c024eb8526df82))
* **tests:** update createGame function to include navigation option and adjust related tests ([3f9e646](https://github.com/thecaaz/daily-challenges-web/commit/3f9e6464af980e054f44cc4cea0aa9d3f58a09b0))
* **ui:** extract SubmissionCard and make highscores clickable; SPA navigation; disable submit when already submitted ([c3eaab6](https://github.com/thecaaz/daily-challenges-web/commit/c3eaab6267526d6bb757df3a04763309d2159bfa))
* **ui:** uniform thumbnails for games & submissions ([30aedb2](https://github.com/thecaaz/daily-challenges-web/commit/30aedb23469987226ab0b7095b63df2fbb849883))


### Bug Fixes

* Allow insecure cookie for access token ([060b9ea](https://github.com/thecaaz/daily-challenges-web/commit/060b9eaa1f15e046636948a63d729e59503a5977))
* allow multiple submissions per user/game (prepare per-day uniqueness) ([b3de892](https://github.com/thecaaz/daily-challenges-web/commit/b3de8929b55478d76db92c971d43dff6d16bef0c))
* **frontend:** use global snackbar in Admin and Submit pages ([635e43a](https://github.com/thecaaz/daily-challenges-web/commit/635e43a7bbc1a0793659c7a798b59f198f1cdb56))
* **GameSubmissions:** remove "Show todays submissions" button ([aac5204](https://github.com/thecaaz/daily-challenges-web/commit/aac52041d47d53634fe158ed403a50fd09e7b4a6))
* **ideas:** correct timezone handling note and remove redundant comment ([e04c6e2](https://github.com/thecaaz/daily-challenges-web/commit/e04c6e2bea7afb9289a5b9ed7cdf094c65a9c311))
* semantic release dependencies ([a4d4f12](https://github.com/thecaaz/daily-challenges-web/commit/a4d4f122e82f1be11a8953d1fa443b6d191e6b6b))
* small code smells ([ddad8f7](https://github.com/thecaaz/daily-challenges-web/commit/ddad8f7a88464e1f14b8ca517d63eb10c6a7eca8))
* **submission:** prevent page scroll while mousewheel zooming ([fa2ec0a](https://github.com/thecaaz/daily-challenges-web/commit/fa2ec0ab02eb0a6c4a07202649e56ac0f8f7d1e0))
* **submissions:** enforce per-day submission using game's reset time/timezone ([cc5934e](https://github.com/thecaaz/daily-challenges-web/commit/cc5934e2ca7baa35cd21f3abe73fa6465f536dc9))
* **submission:** zoom towards mouse position when wheel-zooming ([677018b](https://github.com/thecaaz/daily-challenges-web/commit/677018b054d8e718dcbfb88f9c7e331a40e167ba))

# Changelog

All notable changes to this project will be documented in this file.
