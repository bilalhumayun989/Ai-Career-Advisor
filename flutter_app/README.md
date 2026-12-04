# Noesis Flutter app

Flutter client for the existing career guidance Express API. This folder contains the Noesis Flutter app and mobile UI; it does not change the web app or backend.

## Requirements

- Install Flutter and verify with `flutter doctor`.
- Flutter 3.35.1 or newer is required for the Google Mobile Ads plugin.
- The app name is Noesis. From this directory run `flutter pub get` and `flutter run`.
- Start the existing backend from `server/` with `npm run dev`.

## API address

The app defaults to the deployed backend at `http://187.127.204.45/career-advisor`. To use a local backend instead, override it with `--dart-define=API_BASE_URL=http://localhost:5000` for Chrome or an iOS simulator, `http://10.0.2.2:5000` for an Android emulator, or your computer's LAN IP for a physical phone.

Start the backend in a separate terminal with `cd server` followed by `npm run dev`. Then start Flutter from this `flutter_app` directory with `flutter run -d chrome` or `flutter run` for an attached mobile device/emulator.

Current API endpoints used:

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `PATCH /api/auth/profile`
- `PATCH /api/auth/password`
- `POST /api/career`

The sign-in screen can email an 8-digit password-reset code. Codes expire after 10 minutes, can be requested once per minute, and allow up to five attempts. Configure SMTP in the ignored `server/.env` file; see `server/.env.example` for the required variable names. For Gmail, use an App Password (not your normal account password) and remove any display spaces from it. Do not commit real mail credentials. The Gmail settings use SSL on port 465.

Career analysis currently does not require the login token, matching the existing server behavior.

The Flutter app keeps up to 10 previous analysis results in secure local storage, separated by signed-in email. This history is available on that device and is not synced to the backend or other devices.

The supplied backend URL uses plain HTTP. Use HTTPS before sending real passwords or releasing the app publicly; Android cleartext traffic is enabled in the manifest only to allow this current URL to connect.

## Google Mobile Ads

The app initializes Google Mobile Ads on Android and iOS and shows a banner above the signed-in dashboard navigation. The banner is hidden until it loads; ads are not requested on web or desktop.

Google's official test app IDs and banner ad unit IDs are configured for Android and iOS. Keep these test IDs while developing and testing, and never click live ads during testing. Before publishing, replace the app IDs in `android/app/src/main/AndroidManifest.xml` and `ios/Runner/Info.plist`, and replace the platform-specific banner unit IDs in `lib/widgets/home_banner_ad.dart` with IDs from your AdMob account.

The Android minimum SDK setting is unchanged.
