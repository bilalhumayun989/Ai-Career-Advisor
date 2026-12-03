# Noesis Flutter app

Flutter client for the existing career guidance Express API. This folder contains the Noesis Flutter app and mobile UI; it does not change the web app or backend.

## Requirements

- Install Flutter and verify with `flutter doctor`.
- The app name is Noesis. From this directory run `flutter pub get` and `flutter run`.
- Start the existing backend from `server/` with `npm run dev`.

## API address

The app defaults to the deployed backend at `http://187.127.204.45/career-advisor`. To use a local backend instead, override it with `--dart-define=API_BASE_URL=http://localhost:5000` for Chrome or an iOS simulator, `http://10.0.2.2:5000` for an Android emulator, or your computer's LAN IP for a physical phone.

Start the backend in a separate terminal with `cd server` followed by `npm run dev`. Then start Flutter from this `flutter_app` directory with `flutter run -d chrome` or `flutter run` for an attached mobile device/emulator.

Current API endpoints used:

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `PATCH /api/auth/profile`
- `PATCH /api/auth/password`
- `POST /api/career`

Career analysis currently does not require the login token, matching the existing server behavior.

The Flutter app keeps up to 10 previous analysis results in secure local storage, separated by signed-in email. This history is available on that device and is not synced to the backend or other devices.

The supplied backend URL uses plain HTTP. Use HTTPS before sending real passwords or releasing the app publicly; Android cleartext traffic is enabled in the manifest only to allow this current URL to connect.
