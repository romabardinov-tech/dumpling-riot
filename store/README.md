# Store listing candidate — 0.81.0

EN and RU copy is in metadata.json. Use the same localized description on App Store and Google Play; copy the short description to Google Play and the subtitle/keywords to App Store Connect. Keep online co-op out of the offline-native listing. Title, subtitle and Google Play short/full fields were length checked; keyword fields checked in UTF-8 bytes.

## Screenshots and promotional art
The existing API 34 native report (run 46418390240) contains real 1920×1080 captures, but all show Android's first-use "Viewing full screen" SystemUI overlay. They are QA evidence only, not store assets. Previous touch checks used CDP and did not verify real Android input through that overlay. The updated audit dismisses the overlay through UIAutomator/ADB and uses Android screen-coordinate taps on immersive builds. Store capture push is tied to exact native run 46417968016 and verifies source SHA256, version and profile; no new native binary is required. New screenshots are pending actual runtime and visual inspection.

Capture order: combat with unobstructed HUD and actual enemies; hero selection; arena selection; boss encounter; campaign/secret dimension; optional upgrade screen. Do not fabricate gameplay or claim untested features. Use localized screenshots where UI text differs. Avoid graphic gore in public promotional assets. Google Play feature graphic: 1024×500, original brand icon and title, no fake gameplay or ranking claims. App Store screenshots must match supported device sizes; do not relabel or stretch Android captures as iOS screenshots. Capture iPhone/iPad separately on supported devices or simulators. No feature graphic or final screenshots yet.

Official field requirements: https://support.google.com/googleplay/android-developer/answer/9859152 ; https://support.google.com/googleplay/android-developer/answer/9866151 ; https://developer.apple.com/help/app-store-connect/reference/app-information/app-information/ ; https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/ .

## Before submission
Confirm publisher identity, support email and final privacy policy. Answer age rating / content questionnaire truthfully for fantasy horror, violence, fear and any blood effects. Do not guess the official rating. Verify privacy declarations and content rights against the signed build. No actual store listing or publishing action performed.
