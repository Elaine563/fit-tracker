# Fit Tracker

A personal fitness tracker for Android: follow creator-style programs, log every set with an auto rest timer, see each move as a 3D demo, track PRs, body measurements and streaks. English / 中文.

## Get the app
Every push to `main` builds an APK with GitHub Actions. Open **Releases** on your Android phone, download the newest `FitTracker-1.0.N.apk` and install it (allow "Install unknown apps" for your browser once). New builds install over the old one and keep your data.

## What's inside
- **Accounts** – sign up / log in per person. Accounts live on the device only (no cloud sync yet); each account's history is separate. Passwords are hashed (PBKDF2).
- **First run** – choose language → short tour → create account → design avatar (or skip for a clean one) → goal questionnaire → matched programs.
- **Programs** – similar-style programs inspired by public creators' training principles (labelled unofficial, with links to the official sources), a program editor, and **Import a program** (paste text from any role model's program).
- **Workout logging** – set table, completion %, automatic rest timer, PRs (estimated 1RM), body measurements, history, streaks and badges.
- **3D demos** – a realistic human (Mixamo "Michelle") retargeted from one driver rig, with equipment and muscle highlighting. Users can import **their own realistic avatar** as a rigged `.glb` (e.g. from Avaturn or MetaPerson Creator, made from a selfie).

## Project layout
```
src/index.html        page + styles (JS is inlined at build time)
src/js/               ui.js (EN/中文 text), data.js (exercises, programs), main.js (screens, accounts),
                      viewer3d.js (3D viewer, avatars), rig.js / retarget.js / muscles.js (animation)
src/models/           female.glb + texture region mask for recolouring
src/vendor/           three.js r128, GLTFLoader, RoomEnvironment, Inter font (bundled for offline use)
scripts/build.py      assembles www/ (Capacitor webDir)
scripts/make_icons.py app icon + splash
android/              Capacitor Android project
```

## Build locally
```
npm ci
python3 scripts/build.py
npx cap sync android
cd android && ./gradlew assembleDebug     # needs JDK 21 + Android SDK
```

## Credits & notes
3D figure: Mixamo "Michelle" (three.js examples). Programs are similar-style versions built from published training principles, not creators' official programs. Check with a professional if you have an injury.
The debug signing key in `android/app/` is committed on purpose so updates install over earlier builds; use a separate private key before publishing to Google Play.
