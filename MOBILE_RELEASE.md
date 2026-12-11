# OrPath mobile release preparation

## Current architecture

OrPath is a Next.js 15 application with server-backed routes and Supabase authentication/data. A forced static export is not currently appropriate because it can break server routes and dynamic application behaviour.

The Capacitor integration currently uses the hosted production origin (https://or-path.vercel.app) so existing Next.js APIs and authentication redirects remain available while native functionality is introduced. This is a development bridge, not a final App Store approval claim. Apple guideline 4.2 requires meaningful app-specific functionality beyond a repackaged website.

## App identity

- Display name: OrPath
- Application ID: com.ekopdesignz.orpath
- Android package: com.ekopdesignz.orpath
- iOS bundle identifier: com.ekopdesignz.orpath
- Tagline: Let the Word Lead.

Treat the application ID as permanent once the first store listing is created.

## Local setup

Requirements:
- Node.js 22+
- Android Studio and Android SDK for Android builds
- macOS with Xcode for local iOS builds
- Apple Developer Program membership for device distribution
- Google Play Console account for Play distribution

Run these commands from the repository root:

    npm install
    npx cap add android
    npx cap add ios
    npx cap sync
    npm run cap:android
    npm run cap:ios

Do not commit signing keys, provisioning profiles, keystores, service-role keys, or production secrets.

## Native integration added

- Capacitor runtime and CLI
- Android and iOS platform packages
- Native status-bar styling
- Native splash-screen handling
- Native Android back-button routing
- Native keyboard configuration
- Browser, haptics, network and share plugins installed for subsequent feature integration

## Required work before private beta

1. Replace the hosted-origin bridge with a reviewed production architecture and document offline behaviour.
2. Implement native share, haptics, network status, deep links and push notifications where appropriate.
3. Verify Supabase OAuth callback URLs and secure session persistence on real devices.
4. Add native offline Scripture storage and sync conflict handling.
5. Implement and test account deletion, privacy disclosures and support links.
6. Verify Bible translation and audio distribution rights.
7. Add app icons, launch assets, screenshots and store metadata.
8. Test Android and iOS on physical devices, including accessibility, keyboard, back navigation, network loss and app lifecycle.
9. Create signed Android App Bundle and iOS archive; never store signing credentials in Git.

## Release gates

- Web readiness: production web routes and APIs pass regression tests.
- Mobile preparation: Android and iOS projects build and launch on devices.
- Private beta: Play testing and TestFlight builds are available to invited testers.
- Store submission: complete metadata, privacy forms, reviewer access and signed binaries.
- Public launch: both stores approve the release.

A Git commit or successful web deployment does not by itself mean a native build or store submission is complete.
