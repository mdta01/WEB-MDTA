# SIMADIN Mobile — APK Android (4 Peran)

Proyek shell Android (Capacitor 9) untuk aplikasi SIMADIN: **Kepala**, **Guru**,
**Bendahara**, **Wali**. Satu codebase, 4 product flavor.

## Struktur

```
mobile/
  android/
    capacitor-android/        # library Capacitor 9.2.1 (vendored, tanpa npm)
    app/src/main/             # manifest, ikon logo madrasah, splash, tema
    app/src/{kepala,guru,bendahara,wali}/assets/
        capacitor.config.json # appId + nama aplikasi per peran
        public/               # web bundle SIMADIN (built Vue) per peran
    keystore/
        simadin-release.jks   # signing key release (tetap, reproducible)
        keystore.properties   # password signing
  ...
```

## Hal penting yang sudah diterapkan

1. **Ikon logo madrasah** — launcher adaptive (v26+) + legacy semua densitas +
   splash, digenerate dari `logo-simadin.png` (bukan ikon default Capacitor).
   Regenerasi: `node scripts/gen-simadin-icons.mjs` (butuh `sharp`, logo di
   `/tmp` — jika sudah hilang, ekstrak dari APK lama: `assets/public/logo-simadin.png`).
2. **Fix "blank hijau"** — akar masalah: service worker (sw.js) di dalam WebView
   menyimpan cache versi lama; setelah update APK, index.html lama dilayani dari
   cache → chunk hash baru 404 → layar hijau kosong + versi tampilan basi.
   Solusi: script inline di `index.html` setiap boot meng-unregister SW dan
   membersihkan CacheStorage. Ditambah `backgroundColor` WebView disamakan
   `#064e2b` (tidak ada flash hijau/putih), splash Android 12+ hijau + logo.
3. **Versi sinkron** — `versionName` di `app/build.gradle` WAJIB sama dengan
   string versi di UI aplikasi (`SettingsView-*.js`, `LoginView-*.js` di
   `app/src/*/assets/public/assets/`) dan konstanta `SIMADIN_APK_VERSION` di
   web (`src/components/sections/UnduhApkSection.tsx`).

## Cara rilis versi baru

1. Naikkan versi di 3 tempat (harus identik):
   - `mobile/android/app/build.gradle` → `versionCode` (naik +1) & `versionName "1.0.x"`
   - `app/src/{role}/assets/public/assets/SettingsView-*.js` + `LoginView-*.js`
     → string `"1.0.x"` (atau ganti web bundle hasil build terbaru)
   - `src/components/sections/UnduhApkSection.tsx` → `SIMADIN_APK_VERSION`
2. Commit + push ke `main` → workflow **"Build SIMADIN APK (Release)"** berjalan
   otomatis (atau trigger manual di GitHub → Actions).
3. Workflow mem-build 4 APK signed release, memverifikasi signature, lalu
   commit `public/apk/simadin-{role}-1.0.x-release.apk` → Vercel deploy otomatis.

## Build manual (lokal, butuh Android SDK)

```bash
cd mobile/android
./gradlew assembleWaliRelease   # atau assembleKepalaRelease, dst.
# hasil: app/build/outputs/apk/{role}/release/app-{role}-release.apk
```

## Signing

- Keystore tetap di-commit (repo privat, distribusi internal madrasah) supaya
  semua build reproducible dan update APK bisa meng-install-over versi lama.
- SHA256 sertifikat: `EC:34:E1:C1:B1:64:BF:F6:F1:BF:92:6F:6C:95:4C:E3:69:DC:18:3D:CE:45:F0:4E:03:36:71:85:C6:1C:AE:F1`
- JANGAN regenerate keystore tanpa alasan kuat — APK dengan key berbeda tidak
  bisa menggantikan APK lama (wajib uninstall dulu).
- `minifyEnabled + shrinkResources` aktif untuk release (ukuran kecil).

## Catatan teknis

- Capacitor 9.2.1, compileSdk 37, minSdk 26 (Android 8+), targetSdk 37.
- Tanpa plugin native (config StatusBar/Keyboard pada APK lama tidak aktif —
  `capacitor.plugins.json` kosong) → shell ramping, web bundle jalan apa adanya.
- API: `https://simadin-api.mdtamiftahululum001.workers.dev` (Cloudflare —
  tidak disentuh dari repo ini).
- `versionCode` = angka patch x10? Tidak — pola saat ini: 1.0.8 → code 8,
  1.0.9 → code 9 (major*100+minor*10+patch bila perlu nanti).

## Quirks AGP 9 yang sudah diatasi CI (jangan dihapus)

1. `buildFeatures { resValues true }` — AGP 9 menonaktifkan resValues default;
   tanpa ini: "defaultConfig contains custom resource values, but the feature is disabled".
2. Mirror aliyun di root `build.gradle` — Maven Central sering HTTP 429 di runner CI.
3. `values/ic_launcher_background.xml` template harus dihapus (duplikat dengan
   `colors.xml`).
4. Release build meng-obfuscate nama resource (res/-B.png dst.) — normal, ikon
   tetap muncul via resources.arsc.
