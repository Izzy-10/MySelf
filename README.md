# My Self

Plan, post and grow your content from one place. My Self is a social media planner built in South Africa, for creators, brands and agencies.

**Live site:** https://izzy-10.github.io/my-self/

## What works today

| Screen | What it does |
| --- | --- |
| Calendar and scheduling | Add, edit and delete planned posts with a platform and a date and time |
| My Diary | Write daily entries. Your draft saves as you type |
| Dashboard | Shows scheduled posts, your next post and diary entries. Export and import backups |
| Media library | Add photos and videos to preview them (stays on your device, clears on close) |
| Link in bio | Edit your name and three links and see the page update live |
| Influencers | Sample creator groups only |
| Login / Sign up | Sign in with Google, or use email and password with password reset, powered by Firebase |

When you are logged in, your calendar and diary sync across your devices. When you are not, they save on your device only.

## What is not built yet

- Auto-publishing to Instagram, TikTok, Facebook and the other platforms
- Real creator matching and campaign tracking
- Cloud storage for the media library
- Analytics and best-time-to-post suggestions

## Built with

- HTML, CSS and JavaScript in a single `index.html` (no build step)
- Firebase Authentication and Cloud Firestore (Firebase JS SDK 10.14.1, loaded from Google's CDN)
- GitHub Pages for hosting
- Light and dark theme that follows the device setting

## Run it locally

1. Clone the repo:
   ```bash
   git clone https://github.com/Izzy-10/my-self.git
   cd my-self
   ```
2. Serve the folder (Firebase needs `http://`, not `file://`):
   ```bash
   python3 -m http.server 8000
   ```
3. Open http://localhost:8000

To log in from localhost, add `localhost` to Authentication, Settings, Authorized domains in the Firebase console.

## Deploy on GitHub Pages

1. Push `index.html` and this README to the `main` branch.
2. Go to Settings, then Pages. Set the branch to `main` and the folder to `/ (root)`.
3. Add `izzy-10.github.io` to Authentication, Settings, Authorized domains in Firebase.

## Firebase setup

1. Create a Firebase project and add a web app.
2. Turn on Email/Password and Google under Authentication, Sign-in method. For Google, set a public-facing name and a support email.
3. Create a Firestore database.
4. Paste your web app config into the `firebaseConfig` object near the bottom of `index.html`.
5. Publish these Firestore rules (merge them into your existing rules if the project is shared):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

The web API key is not a secret. These rules are what keep each person's data private, so do not skip them.

## How your data is stored

- Posts are saved at `users/{uid}/posts/{id}` and diary entries at `users/{uid}/diary/{id}`.
- On this device, data is mirrored in the browser's local storage so the app works offline.
- Logging out clears the local copy, so the next person on a shared phone cannot read your diary. Your data comes back when you log in.
- Use Export backup on the Dashboard to keep a copy of your calendar and diary as a file.

## Roadmap

- Cloud media library
- Platform connections and auto-publishing
- Analytics
- Creator discovery

## Author

Built by **Sizwe Sicelimpilo Sibiya**, Durban, South Africa.

- GitHub: [Izzy-10](https://github.com/Izzy-10)
- TikTok: [@sizwesibiya7](https://www.tiktok.com/@sizwesibiya7)
