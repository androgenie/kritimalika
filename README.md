# Kritimalika

724 Carnatic kritis in one offline page: https://kritimalika.pages.dev, also wrapped as an Android app with Capacitor.

Copyright (C) 2026 Libin Thathappilly

This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version. It is distributed WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See [LICENSE](LICENSE).

The kritis themselves are not covered by this licence: Kritimalika lists their titles, ragas and composers, and includes no lyrics, notation or recordings. The embedded Eczar and Hind fonts are under the SIL Open Font License.

## Development

- The app is `www/index.html`. The version comes from `package.json`; raise `versionCode` in `android/app/build.gradle` by hand.
- Build: `npm install`, `npx cap sync android`, then `cd android && ./gradlew assembleDebug`.
- After changing dependencies or fonts: `npm run notices`, and commit `www/licenses/`.
