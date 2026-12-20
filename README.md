# Kritimalika

A garland of 724 Carnatic kritis that works offline. It is a single web page, live at https://kritimalika.pages.dev, and the same page wrapped as an Android app with Capacitor.

## What it does

- Lists each kriti's title, raga and composer. It does not include lyrics, notation or recordings.
- Searches and filters by kriti, raga and composer.
- Draws the arohana and avarohana of many of its ragas, and plays them as plain scales, without gamakas, with a choice of sruti and a tanpura drone.
- Covers the 72 melakartas, composers, sets and talas.
- Has a Recall practice mode and your own saved list, with shareable links.
- The Android app has no internet permission, no ads and no tracking.

## Install

Android 8.0 or newer.

- **GitHub Releases:** download the APK from the [latest release](https://github.com/androgenie/kritimalika/releases/latest) and open it. Android will ask you to allow installs from your browser or file manager.
- **Obtainium:** add an app with the URL `https://github.com/androgenie/kritimalika` to get updates.

To check that a downloaded APK is genuine, run `apksigner verify --print-certs kritimalika-1.0.0.apk`. The signing certificate's SHA-256 digest is:

```
f935743a124a893f032cc252f7bc99b1d13d470efaf393290e38949de124781d
```

## Build

You need Node.js 24 or newer, JDK 21 and the Android SDK (platform 37). Point `ANDROID_HOME` at the SDK.

```
npm ci
npx cap sync android
cd android
./gradlew assembleRelease
```

Without a `keystore.properties` file this gives an unsigned APK, `android/app/build/outputs/apk/release/app-release-unsigned.apk`. To sign it, create `keystore.properties` in the project root. Git ignores it.

```
storeFile=/absolute/path/to/your.jks
storePassword=...
keyAlias=...
keyPassword=...
```

For a debug build, run `./gradlew assembleDebug` instead.

## Development

- The app is `www/index.html`. `versionName` comes from `version` in `package.json`; raise `versionCode` in `android/app/build.gradle` by hand.
- After changing dependencies or fonts, build once, then run `npm run notices` and commit `www/licenses/`.

## Licence

Copyright (C) 2026 Libin Thathappilly

Built by Libin Thathappilly with Claude.

This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version. It is distributed WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See [LICENSE](LICENSE).

The kritis themselves are not covered by this licence: Kritimalika lists their titles, ragas and composers, and includes no lyrics, notation or recordings. The embedded Eczar and Hind fonts are under the SIL Open Font License.
