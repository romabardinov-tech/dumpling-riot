# Dumpling Riot — owner-controlled release handoff

## Verified candidate 0.81.0 (V81.2)
- Native build: https://github.com/romabardinov-tech/dumpling-riot/actions/runs/46417968016
- Android runtime QA: https://github.com/romabardinov-tech/dumpling-riot/actions/runs/46418390240
- Android debug APK: https://github.com/romabardinov-tech/dumpling-riot/actions/runs/46417968016/artifacts/15377507297
- Android unsigned AAB: https://github.com/romabardinov-tech/dumpling-riot/actions/runs/46417968016/artifacts/15378177194
- iOS unsigned device archive: https://github.com/romabardinov-tech/dumpling-riot/actions/runs/46417968016/artifacts/15377163272
- iOS simulator: https://github.com/romabardinov-tech/dumpling-riot/actions/runs/46417968016/artifacts/15377587681

These are build artifacts, not published store apps. Artifacts expire. Download and preserve the original ZIPs, build-profile.json and SHA256SUMS.txt. Verify checksums against the included manifest. Native Android runtime passed on API 34 emulator, landscape full-screen, offline fresh install, touch weapon switch, manual pause and HOME/foreground explicit resume. iOS device archive compiled; no physical iOS execution. No physical Android device, API 36 runtime, cutout/swipe, store submission, production signing or exact wave-clock continuity verified.

## Android — sign locally
Use JDK 21, Bash, unzip, Python 3 and sha256sum (Linux/WSL). The owner creates or selects their upload keystore outside this repository. Do not upload the keystore, passwords or recovery details to chat, GitHub or public storage. Back up the key securely. Compare the certificate fingerprint to the intended Play Console app's upload certificate; avoid using an unrelated key.

Unzip the release AAB artifact and verify its checksum. Run:
```bash
bash scripts/sign-android-release.sh \
  /path/to/dumpling-riot-release-unsigned.aab \
  /private/path/to/upload-key.jks \
  your-upload-alias \
  /path/to/dumpling-riot-signed.aab
```
The script prompts for passwords via JDK tools, displays the certificate and requests explicit SIGN confirmation, refuses overwrite or already-signed input, verifies the JAR signature and compares hashes of non-signature payload files. The owner must independently verify the intended upload certificate. This script has not yet been executed against an owner key. No credentials are needed in CI. Use Play Console's internal test track before production.

## iOS — Xcode signing
On the owner's Mac, open the repository's exact candidate source and install its dependencies. Generate iOS platform (`npm run ios:init`), sync and run the same branding/version steps documented in the native workflow. Open `ios/App/App.xcodeproj` and select the owner's Apple Developer team under Signing & Capabilities. Use bundle ID com.dumplingriot.game if available for that team; if not, update the project deliberately and rebuild. Set marketing version 0.81.0 and build 1.81.0. Use the supported Xcode distribution signing flow to create a signed device archive and upload to TestFlight/App Store Connect. The existing unsigned archive is a build proof, not an IPA ready for installation. Do not assume Organizer can distribute an unsigned archive without rebuilding/signing.

## Release blockers requiring owner input and verification
- Confirm publisher identity, support/privacy contact and official privacy policy URL; current privacy.html explicitly remains pre-release. Review native offline and web online privacy disclosures separately.
- Confirm App Store and Play developer accounts, app identifiers, distribution countries, age-rating questionnaire (horror/violence), content rights and store privacy/data safety declarations for the actual release binary.
- Verify current store requirements in the owner consoles; do not infer approval from successful compilation.
- Test signed release on physical Android and iPhone, including foreground/background, save recovery, audio interruptions, cutout safe areas and sustained play.
- Store listing assets and screenshots must match actual signed gameplay.
- Never submit or publish automatically without owner approval.

This handoff does not change application code or version.
