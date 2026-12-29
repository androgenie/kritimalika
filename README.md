# Kritimalika

A garland of 724 Carnatic kritis that works offline. It is a single web page, live at https://kriti.libinthathappilly.com, and the same page wrapped as an Android app with Capacitor.

## What it does

- Lists each kriti's title, raga and composer. It does not include lyrics, notation or recordings.
- Searches and filters by kriti, raga and composer.
- Draws the arohana and avarohana of many of its ragas.
- Plays those scales plainly, without gamakas, in tune with a tanpura drone and in the sruti you choose.
- Has a Swara playground to build your own phrases, see which ragas use their swaras, and keep them in My phrases.
- Downloads many ragas and your own phrases as audio files.
- Offers three tanpura styles: Plucked, Smooth and Twin.
- Restores your saved list or phrases from a link.
- Covers the 72 melakartas, composers, sets and talas.
- Has a Recall practice mode and your own saved list, with shareable links.
- The Android app has no internet permission, no ads and no tracking.

<p>
<img src="fastlane/metadata/android/en-US/images/phoneScreenshots/1.png" width="30%" alt="Kriti of the day">
<img src="fastlane/metadata/android/en-US/images/phoneScreenshots/2.png" width="30%" alt="Swara playground">
<img src="fastlane/metadata/android/en-US/images/phoneScreenshots/4.png" width="30%" alt="Tala keeper">
</p>

## Install

Android 8.0 or newer.

- **GitHub Releases:** download the APK from the [latest release](https://github.com/androgenie/kritimalika/releases/latest) and open it. Android will ask you to allow installs from your browser or file manager.
- **Obtainium:** add an app with the URL `https://github.com/androgenie/kritimalika` to get updates.

To check that a downloaded APK is genuine, run `apksigner verify --print-certs kritimalika-1.1.0.apk`. The signing certificate's SHA-256 digest is:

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

- The app is `www/index.html`. `versionName` comes from `version` in `package.json`, and `VER` in the page must match it (the build checks this); raise `versionCode` in `android/app/build.gradle` by hand.
- After changing dependencies or fonts, build once, then run `npm run notices` and commit `www/licenses/`.

## Licence

Copyright (C) 2026 Libin Thathappilly

Built by Libin Thathappilly with Claude.

This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version. It is distributed WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See [LICENSE](LICENSE).

The kritis themselves are not covered by this licence: Kritimalika lists their titles, ragas and composers, and includes no lyrics, notation or recordings. The embedded Eczar and Hind fonts are under the SIL Open Font License.

The licence does not cover the Kritimalika name and logo. If you publish a changed version, give it a different name and logo.
