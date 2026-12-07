# ChallengeResolver

**Candidate number: 33**

ChallengeResolver is an Expo and Firebase application for creating and completing location-based challenges. Challenges are shared between authenticated users, while answers, evidence images and progress belong to each user separately.

The application interface is in Norwegian. The tested delivery platforms are web and iOS. Android is not a tested delivery target, even though template configuration and an Android script remain in the project.

An internet connection is required for authentication, Firebase operations and the web map. Run the application locally using the instructions below.

## Examiner accounts

Use email and password login with the dedicated test account:

| Field | Value |

Testing account for usage
| Email | Exam@email.com |
| Password | Exam123 |


Users can also register an account through "Registrer deg". Google sign-in is available on web and in the configured iOS development build.

## Requirements for local development

- Node.js 24 with npm. Development used Node.js 24.22.3.
- An internet connection.
- The project files, including `package.json` and `package-lock.json`.
- The Firebase and API configuration described below.
- For local iOS builds: macOS, Xcode, its command line tools and an installed iOS Simulator runtime.
- For a physical iPhone: device pairing, Developer Mode and valid development signing.

The project uses Expo SDK 57. Use the versions in `package-lock.json` rather than upgrading packages as part of the initial setup.

## Install dependencies

Extract the project and open a terminal in the folder containing `package.json`.

```bash
npm install or npm ci
```

This installs the dependencies recorded in the lockfile. A global Expo CLI installation is not required.

## Environment configuration

The submission includes a configured .env file for the existing Firebase project. Keep this configuration to access the supplied test account and shared challenges.

The values below are placeholders showing the required variable names. Keep the configured values in the supplied `.env` file.

```env
EXPO_PUBLIC_FIREBASE_API_KEY=YOUR_FIREBASE_API_KEY
EXPO_PUBLIC_FIREBASE_APP_ID=YOUR_FIREBASE_APP_ID
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=YOUR_FIREBASE_AUTH_DOMAIN
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=YOUR_FIREBASE_MESSAGING_SENDER_ID
EXPO_PUBLIC_FIREBASE_PROJECT_ID=YOUR_FIREBASE_PROJECT_ID
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=YOUR_FIREBASE_STORAGE_BUCKET
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=YOUR_GOOGLE_IOS_CLIENT_ID
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=YOUR_GOOGLE_MAPS_BROWSER_KEY
```

The six Firebase values are the web application configuration from Firebase project settings. The iOS Google client ID must match the OAuth setup and reverse-client URL scheme in `app.json`. The browser map key must permit the website used to run the app and the Maps JavaScript API.

These `EXPO_PUBLIC_` values are included in the client application. They are not a place for service-account private keys, OAuth client secrets or account passwords.

When using the existing Firebase project, use its configuration so the supplied test account and shared data are available. A new Firebase project will not contain those accounts or challenges. It also needs Authentication providers, Firestore, Storage, rules and Google API configuration set up separately.

After changing environment configuration, restart the development server and reload the app.

## Run on web

```bash
npm run web
```

Expo normally opens the browser at `http://localhost:8081`. Use the address printed in the terminal if a different port is selected. The Firebase authorised domains and Google Maps website restrictions must permit the local address being used.

Allow camera and location permissions when testing those features. Permission settings are controlled by the browser and operating system. Mock Location can be used without granting GPS permission.

## Run on iOS

Use an **iOS development build** for the complete application, including its Google authentication configuration. Expo Go is not the intended client for the final setup.

### Simulator

Build and install the development app:

```bash
npx expo run:ios
```

This starts the local build process and normally starts the development server. For later sessions, start the server with:

```bash
npx expo start --dev-client
```

Press `i` in the terminal to open the installed app in the simulator. If native folders are absent, Expo generates the native project during the build process.

Use gallery selection and Mock Location for repeatable simulator tests. Camera capture is disabled in the native simulator by the application. Actual camera operation should be tested on a physical iPhone.

### Physical iPhone

Connect and pair the iPhone with the Mac, enable Developer Mode and run:

```bash
npx expo run:ios --device
```

Select the connected device. If signing fails, open the generated iOS workspace in Xcode, select an available development team and configure automatic signing. Trust the developer certificate on the iPhone if requested.

For later sessions, run `npx expo start --dev-client`, keep the Mac and iPhone on the same local network, and open the installed ChallengeResolver development app.

The configured bundle identifier is `com.candidate33.ChallengeResolver`. Changing the bundle identifier can also require updating the iOS OAuth client configuration. Changes to native dependencies or native app configuration require rebuilding the development app. Ordinary JavaScript, TypeScript and style changes can be loaded through the development server.

## Suggested examination workflow

1. Log in with the examiner account or register an account.
2. Open **Utfordringer**. Check the status filter and open a challenge.
3. Inspect the question, target coordinates and allowed radius.
4. Select **Start utfordring** or **Fortsett utfordring**.
5. Use GPS when physically near the target, or open **Bruk testposisjon (Mock Location)**.
6. For an inside-radius test, enter exactly the target coordinates shown by that challenge and select **Kontroller testposisjon**. The result should be approved.
7. For an outside-radius test, enter a position beyond the allowed radius and verify that the result is rejected. Changing the coordinates should clear the previous approval.
8. Select or capture an image and enter an answer. Use an image smaller than 5 MB for a normal submission.
9. Select **Lagre besvarelse** to save a draft, or **Fullfør utfordring** after all requirements are satisfied. Completion also saves the current image and answer.
10. Return to details, the overview and **Profil** to inspect the saved submission and updated progress.

For a reproducible mock test, an examiner can create a challenge with target latitude `59.91`, longitude `10.75` and radius `100` metres. The same coordinates should be accepted. Latitude `59.92` and longitude `10.75` should be rejected for that challenge. This is a suggested test setup, not a guarantee that a challenge with these values is already stored.

Additional features to inspect:

- **Kart:** select a marker and open its challenge details.
- **Likes and comments:** add or remove a like, post a comment and delete an owned comment through its three-dot menu.
- **Challenge management:** create a challenge, then use the author menu to edit or delete it. Other users should not receive these author controls.
- **Profile:** edit the display name and inspect the counts and completion bar.
- **Progress changes:** reopen a completed attempt as in progress, or confirm a reset to not started. Reopening retains the answer and image but requires a fresh location check. Reset removes the personal submission.
- **Independent progress:** log in with another account to check that shared challenges remain visible while personal answers and statuses remain separate.

## Validation and security rules

Run the TypeScript check from the project root:

```bash
npx tsc --noEmit
```

A successful run finishes without TypeScript errors. This does not replace functional testing or Firebase rule testing. The project currently uses manual workflow tests and selected Firebase Rules Playground simulations rather than an automated test suite.

`firestore.rules` and `storage.rules` contain the rules included for inspection with the submission. Saving these files locally does not publish them. The existing Firebase project uses the rules published in its console. Rules can be reviewed under **Firestore Database → Rules** and **Storage → Rules** by an authorised project administrator.

## Project structure

```text
app/                 Route screens and navigation layouts
api/                 Firebase operations for authentication and application data
components/          Reusable forms, controls and feature components
context/             Shared authentication state
utils/               Data types, location calculations and map helpers
firebaseConfig.ts    Firebase initialisation
firestore.rules      Firestore security rules
storage.rules        Storage security rules
app.json             Expo and native application configuration
```

## Known limitations

- Saving a new image after disconnecting the network can remain pending, including after reconnection. Reliable offline saving and automatic recovery are not implemented.
- Deleting a shared challenge does not automatically remove related comments, user progress or evidence images. Deleting an Authentication account also does not automatically clean these records.
- Firestore updates and Storage uploads or deletions are separate operations. Reset can report an image cleanup failure and offer a retry while the screen remains open.
- Each attempt supports one evidence image. Multiple-image evidence and image editing controls are not implemented.
- The app checks that an answer and image are provided, but does not determine whether the answer is correct or the photo shows the target. Mock Location is intentionally available for examination.
- Display-name changes apply to future contributions. Existing likes, comments and challenge author names retain their saved name snapshots.
- Android, simultaneous-action behaviour and complete accessibility conformance have not been fully tested. Dependency warnings from installation have not been fully audited.

## Documentation

The accompanying report describes the design decisions, implementation, testing and critical reflection. The supplied demo application and lecture examples were used as inspiration and a starting point for development.

Relevant tool documentation:

- [Expo development builds](https://docs.expo.dev/develop/development-builds/introduction/)
- [Expo environment variables](https://docs.expo.dev/guides/environment-variables/)
