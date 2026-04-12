# @streamvault/mobile

Capacitor wrapper that ships StreamVault as a native Android app. The same APK
runs on phones, tablets, Android TV, and Amazon Fire TV Stick — the renderer
auto-detects TV mode from the user agent (`Android TV`, `AFT*`, `WebOS`,
`Tizen`) and enables D-pad spatial navigation.

## Building

```bash
# From the monorepo root, first build the renderer
pnpm --filter @streamvault/renderer build

# Then add the Android platform (first time only) and sync
pnpm --filter @streamvault/mobile add:android
pnpm --filter @streamvault/mobile sync

# Open the project in Android Studio to build the APK
pnpm --filter @streamvault/mobile open
```

## Installing on Fire TV Stick

1. In Fire TV Settings → My Fire TV → Developer Options, enable **ADB Debugging**
   and **Apps from Unknown Sources**.
2. Find your Fire TV's IP address under Settings → Network.
3. From your dev machine:
   ```bash
   adb connect <firetv-ip>:5555
   adb install app/build/outputs/apk/debug/app-debug.apk
   ```
4. The app appears in Apps → Your Apps & Games on the Fire TV home screen.

## Connecting to the desktop instance

Mobile builds do not run the Fastify API server locally. Set the `apiUrl` at
build time to point at a StreamVault desktop instance on your LAN:

```bash
VITE_API_URL=http://192.168.1.50:7780 pnpm --filter @streamvault/renderer build
pnpm --filter @streamvault/mobile sync
```

The renderer's `api/client.ts` picks up `VITE_API_URL` as a fallback when
`window.streamvault.apiUrl` is not set (i.e., outside Electron).
