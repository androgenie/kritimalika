# Kritimalika: Android app (Capacitor)

Kritimalika is a single-page site of 724 Carnatic kritis, live at https://kritimalika.pages.dev.
This project wraps that same page as an Android app with Capacitor. The owner is Libin: explain steps plainly, and ask before anything that
installs software system-wide, signs a release, or can't be undone.

## What's already here

- `www/index.html`: the whole app in one file (about 320 KB). Fonts are embedded as base64,
  the kritis are JSON inside `<script id="data">`, and there are no other web assets.
  Everything works offline.
- `capacitor.config.json`: app id, name, colours, splash settings (check against the current
  Capacitor docs and adjust if keys have changed).
- `assets/`: source images for `@capacitor/assets`:
  `icon-only.png`, `icon-foreground.png`, `icon-background.png` (1024 px, adaptive icon layers)
  and `splash.png` / `splash-dark.png` (2732 px). Brand colours: ground `#15110e`, brass `#e7ab4f`,
  ivory `#f2e8d5`.

## Rules for www/index.html

- It is generated from the website's build, so treat it as a vendored file. Do not reformat,
  minify, split, prettify or "modernise" it. Make only small, surgical edits, and only when needed.
- Its lines are very long (fonts and data). Never read the whole file into context: use grep
  with short patterns and read narrow slices.
- It already knows when it runs inside the app (`IN_APP`, from `Capacitor.isNativePlatform()`):
  - the web "Install app" prompt and buttons are hidden, and the service worker is not registered;
  - "Copy share link" uses `Capacitor.Plugins.Share` when that plugin is installed, otherwise the clipboard;
  - share links always point to https://kritimalika.pages.dev/ (not https://localhost);
  - the Android back button (via `Capacitor.Plugins.App`, `backButton` event) closes the install card,
    then the detail drawer, then any open panel, then goes back in history, then returns to home,
    and finally exits the app.
  These need `@capacitor/app` and `@capacitor/share` installed; no JS bundler is used, the page
  reaches plugins through `window.Capacitor.Plugins`.

## Plan

1. **Check prerequisites** and report what's missing before going further:
   Node (check the current Capacitor version's minimum; Capacitor 8 needs 22+, 9 needs 24+),
   JDK 21, Android Studio with the Android SDK, `ANDROID_HOME` / `ANDROID_SDK_ROOT`, `adb`.
2. **Set up npm and Capacitor** (latest stable):
   `npm init -y`, then install `@capacitor/core`, `@capacitor/android`, `@capacitor/app`,
   `@capacitor/share`, `@capacitor/splash-screen`, and dev dependencies `@capacitor/cli`,
   `@capacitor/assets`. Keep `webDir` as `www`.
3. **Add Android**: `npx cap add android`.
4. **Icons and splash**: `npx @capacitor/assets generate --android` using `assets/`
   (icon background colour `#15110e`, splash background `#15110e`). Check the adaptive icon on
   round and squircle masks; the mark must not be clipped.
5. **Edge-to-edge**: recent Android (targetSdk 35/36) draws the app under the status and
   navigation bars. Capacitor 8+ handles this with its built-in SystemBars support. The page
   already uses `viewport-fit=cover` and `env(safe-area-inset-*)`. Verify on Libin's phone, connected over USB, that the
   top of the page and the bottom tab bar are not hidden behind system bars, and that the
   status-bar icons are light (the app is dark). Fix with config, not by editing the page, if possible.
6. **Android behaviour to verify**:
   - links to YouTube and other sites open in the system browser, not inside the app;
   - scale and tala playback (Web Audio) start after a tap and sound correct; nothing is muted by
     WebView autoplay rules;
   - the back button sequence described above;
   - "Copy share link" opens the Android share sheet;
   - the app works in airplane mode;
   - the theme toggle, saved list and Recall scores survive closing and reopening the app.
7. **Debug build**: `npx cap sync android`, then `cd android && ./gradlew assembleDebug`.
   The APK is at `android/app/build/outputs/apk/debug/app-debug.apk`. Install with
   `adb install -r` on Libin's phone, connected over USB.
8. **Release build**: the release is a signed APK published on GitHub Releases (not an AAB).
   The upload keystore is kept outside the repo and its passwords in `keystore.properties`
   (git-ignored); `android/app/build.gradle` signs only when that file exists. Build with
   `./gradlew assembleRelease`. Remind Libin to keep the keystore and passwords backed up:
   without them he can never publish an update to the same app.
   The app id is `io.github.androgenie.kritimalika` and must not change.
   `versionName` comes from `version` in `package.json`; Gradle reads it.

## Updating the app later

When the website changes, Libin will give you a new `index.html` from the web build:
copy it over `www/index.html`, run `npx cap sync android`, raise `versionCode` by 1 in
`android/app/build.gradle` (and `version` in `package.json`, which sets `versionName`, if he wants),
and build again.

Kriti ids are permanent: share links and saved lists use them, and each is worked out from the
kriti's title and composer. Before correcting a title or composer, keep the old id as an alias,
and check that all ids stay unique.

## Don't

- Don't add a framework, bundler, TypeScript build or extra web files; the single HTML file is the app.
- Don't commit or print keystores or passwords.
- Don't change the site's design or content unless Libin asks.
