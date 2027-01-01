# My Self

Plan, post and grow your content from one place. My Self is a social media planner built in South Africa, for creators, brands and agencies.

**Live site:** https://izzy-10.github.io/my-self/

## What works today

| Screen | What it does |
| --- | --- |
| My Profile | Your landing page after login: name, headline, picture from a social link, Hire me button (any link), bio with starters, education, social links (platform plus link, shown as icons and names), an availability line, a page color picked from the six South African flag colors (red, green, gold, blue, black, white) around a white card, endorsements you approve, and a contact form. Share it at `?u=<your id>` |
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

## Project structure

```
index.html        page frame: header, footer and login box
views/            one small file per screen
  home.html  dashboard.html  calendar.html  media.html  link-in-bio.html
  influencers.html  diary.html  cv.html  guide.html  privacy.html  terms.html
  gate.html  profile.html  public.html
css/styles.css    all styles
js/loader.js      loads the views, then the scripts below in order
js/core.js        helpers, saving on this device, menu and page routing
js/planner.js     calendar, Telegram channel, diary, dashboard, backups, media, link in bio
js/auth.js        login, sign up, Google sign-in, password reset
js/profile.js     My Profile editor and the public profile page
js/theme.js       page colors (South African flag)
js/pagedesign.js  Customize panel for the public page (fonts, shapes, layout, sections)
js/social.js      social links and the Share button
js/diary.js       My Diary (style, prompts, mood, tags, search, export)
js/hooks.js       delete account, bridge to Firebase, start-up
js/cv-render.js   CV data cleaning and the four CV templates
js/cv-builder.js  CV Builder screen (edit, design, suggestions, print, share)
js/firebase.js    Firebase: accounts, cloud saving, handles (module)
js/share.js       footer Share button
404.html          short profile links on GitHub Pages
functions/        Cloud Functions (email alerts, Telegram and LinkedIn posting)
```

To change a screen, edit its file in `views/`. To add a screen, add `views/name.html`, add `name` to the `VIEWS` list in `js/loader.js`, and add it to the `views` list in `js/core.js` if it should be private.

The scripts are plain files that share one scope, so keep their order in `js/loader.js`. The page now loads its screens with `fetch`, so it must be opened through a web server (GitHub Pages or `python3 -m http.server`), not by double-clicking `index.html`.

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

    match /handles/{handle} {
      allow read: if true;
      allow create: if request.auth != null
        && request.resource.data.keys().hasOnly(['uid'])
        && request.resource.data.uid == request.auth.uid
        && handle.matches('^[a-z0-9_]{3,20}$');
      allow delete: if request.auth != null && resource.data.uid == request.auth.uid;
    }

    match /profiles/{uid} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == uid;

      match /endorsements/{id} {
        allow create: if request.resource.data.keys().hasOnly(['name','text','approved','created'])
          && request.resource.data.approved == false
          && request.resource.data.name is string && request.resource.data.name.size() <= 60
          && request.resource.data.text is string && request.resource.data.text.size() <= 400;
        allow read: if resource.data.approved == true
          || (request.auth != null && request.auth.uid == uid);
        allow update, delete: if request.auth != null && request.auth.uid == uid;
      }

      match /messages/{id} {
        allow create: if request.resource.data.keys().hasOnly(['name','email','text','created'])
          && request.resource.data.name is string && request.resource.data.name.size() <= 60
          && request.resource.data.email is string && request.resource.data.email.size() <= 120
          && request.resource.data.text is string && request.resource.data.text.size() <= 1000;
        allow read, delete: if request.auth != null && request.auth.uid == uid;
      }
    }
  }
}
```

The web API key is not a secret. These rules are what keep each person's data private, so do not skip them.

## Privacy

- Only your public profile page can be shared. Every other screen (dashboard, calendar, media, diary and the rest) needs a login and is only for you.
- The screens are locked in the page, and your data is locked by the Firestore rules, so nobody else can read it even if they open the site.

## How your data is stored

- Profiles are public at `profiles/{uid}`. Endorsements and contact messages are saved under it, and only you can read your messages.
- Posts are saved at `users/{uid}/posts/{id}` and diary entries at `users/{uid}/diary/{id}`.
- On this device, data is mirrored in the browser's local storage so the app works offline.
- Logging out clears the local copy, so the next person on a shared phone cannot read your diary. Your data comes back when you log in.
- Use Export backup on the Dashboard to keep a copy of your calendar and diary as a file.

## Extra setup

### 1. Stop spam with App Check
1. In Firebase, open Build, then App Check, and register your web app with **reCAPTCHA v3** (create a key at google.com/recaptcha/admin, add `izzy-10.github.io` as a domain).
2. Paste the **site key** into `RECAPTCHA_SITE_KEY` near the bottom of `index.html`.
3. Upload, open the site, and use it for a few minutes. Check App Check, then Firestore, shows verified requests.
4. Only then tap **Enforce** for Cloud Firestore. Enforcing before the key is in the page will block your own site.
5. To test on `localhost`, App Check prints a debug token in the browser console. Add it under App Check, then Apps, then Manage debug tokens.

### 2. Email alerts and Telegram auto-posting (Cloud Functions)
These need the Firebase **Blaze** (pay as you go) plan. Light use usually stays inside the free allowance, but set a budget alert.

1. Install the tools: `npm install -g firebase-tools`, then `firebase login`.
2. Create a Telegram bot: message @BotFather, send `/newbot`, copy the **token** and the bot's **@username**. Put the @username in `index.html` where it says `@PASTE_BOT_USERNAME`.
3. For email, use a Gmail account with 2-step verification on, then create an **App password** (Google Account, Security).
4. In the repo folder, set the secrets (each command asks for the value):
   ```bash
   firebase functions:secrets:set SMTP_USER
   firebase functions:secrets:set SMTP_PASS
   firebase functions:secrets:set TELEGRAM_BOT_TOKEN
   ```
5. Deploy:
   ```bash
   cd functions && npm install && cd ..
   firebase deploy --only functions,firestore:indexes
   ```
6. The index can take a few minutes to build. Until it is ready, the Telegram job logs an error with a link.

What you get: an email when someone messages or endorses a profile owner, and posts scheduled for **Telegram** go out within about 5 minutes of their time. Each person adds the bot as an admin of their own channel and types the channel name in Calendar and scheduling. Instagram and TikTok need Meta and TikTok app approval, which is the next step.

### 2b. LinkedIn auto-posting
You do the LinkedIn side once. Each person who uses My Self then connects their own LinkedIn.

1. **LinkedIn Page:** create a LinkedIn Page for My Self (linkedin.com/company/setup/new). LinkedIn needs an app to be linked to a Page.
2. **LinkedIn app:** go to linkedin.com/developers, tap Create app, pick your Page, and add a privacy policy address (your site's `#privacy` page).
3. **Products:** on the app's Products tab, add **Share on LinkedIn** and **Sign In with LinkedIn using OpenID Connect**.
4. **Deploy first to get the callback address:** the deploy prints the address of `linkedinCallback`. It looks like `https://us-central1-mutation-soon.cloudfunctions.net/linkedinCallback`.
5. **Redirect address:** on the app's Auth tab, add that exact address under Authorized redirect URLs for your app.
6. **Settings file:** copy `functions/.env.example` to `functions/.env` and set `LINKEDIN_REDIRECT_URI` (the same address) and `SITE_URL` (your website address, for example `https://myself-social.vercel.app`).
7. **Secrets:** copy the Client ID and Client Secret from the Auth tab, then run these. Never paste the secret into a chat or into the repo:
   ```bash
   firebase functions:secrets:set LINKEDIN_CLIENT_ID
   firebase functions:secrets:set LINKEDIN_CLIENT_SECRET
   ```
8. **Deploy:** `firebase deploy --only functions,firestore:indexes`
9. **Test:** log in, open Calendar and scheduling, tap **Connect LinkedIn**, approve, then schedule a LinkedIn post a few minutes ahead.

Good to know:
- LinkedIn logins last about 60 days and cannot be renewed quietly. The page shows the date, and a post waits (up to a day) if the login has expired.
- **Photos and video:** a LinkedIn post can carry 1 to 4 JPG, PNG or GIF photos, or one MP4 video, attached from the Media library. LinkedIn does not allow photos and a video together. The calendar warns about this when you attach files. The server reads the files from Cloud Storage, so Storage must be set up first (see 2d).
- The server only reads files from the poster's own library folder, so nobody can attach another person's file.
- Videos are sent in 4 MB parts. The website limits videos to 50 MB. A larger video may need more time or memory than the default, so keep videos short.
- The token is kept in a server-only collection (`linkedinTokens`). The Firestore rules do not open it to the website, so leave it that way.
- If LinkedIn retires the API version used, change `API_VERSION` in `functions/linkedin.js`.

### 2c. TikTok
Not switched on yet. See `docs/TIKTOK-SETUP.md` for how to register and apply, with paste-ready answers and a demo video script.

### 2d. Cloud storage for the Media library
Photos and videos are saved in Cloud Storage for Firebase, in `users/{uid}/media`. Cloud Storage needs the **Blaze** (pay as you go) plan, and some free usage is still included each month. Check firebase.google.com/pricing for the current allowance.

1. In Firebase, open Build, then **Storage**, then Get started.
2. Choose production mode, and a location. A US location (for example `us-central1`) is covered by the always-free tier, as the Firebase pricing page describes.
3. Open the **Rules** tab, paste this and Publish:
   ```
   rules_version = '2';
   service firebase.storage {
     match /b/{bucket}/o {
       match /users/{uid}/media/{file} {
         allow read: if request.auth != null && request.auth.uid == uid;
         allow create, update: if request.auth != null && request.auth.uid == uid
           && request.resource.size < 50 * 1024 * 1024
           && request.resource.contentType.matches('(image|video)/.*');
         allow delete: if request.auth != null && request.auth.uid == uid;
       }
     }
   }
   ```
4. Set a budget alert in Google Cloud so a bill can never surprise you.

Good to know:
- Each file has a long web address with a secret token. Anyone who has that exact address can open the file, so people should not share those addresses.
- Deleting an account also deletes the person's files.
- The website limits each person to 60 files, 25 MB per photo and 50 MB per video.

**One more step for sharing files from a post (CORS):** when someone taps Post now on a post with attached files, My Self downloads the files in the browser and hands them to the phone's share sheet. Your Storage bucket must allow that. Without this step, the files open in new tabs instead.
1. Open Google Cloud Shell for your project (console.cloud.google.com, then the terminal icon).
2. Upload `docs/cors.json` (the three-dot menu, then Upload), and add your own website address to it if it is different.
3. Run this, replacing the bucket name with the one shown on your Firebase Storage page:
   ```bash
   gcloud storage buckets update gs://mutation-soon.firebasestorage.app --cors-file=cors.json
   ```

### 3. Short profile links
Pick a page name in My Profile and share `https://izzy-10.github.io/my-self/yourname`. The `404.html` file makes that work on GitHub Pages, so keep it in the repo root.

### 4. Custom domain
1. Buy a domain (for example a `.co.za`).
2. In the repo, go to Settings, then Pages, then Custom domain, enter it and Save (GitHub adds a `CNAME` file).
3. At your registrar add the DNS records GitHub shows: `A` records for the root domain (185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153) or a `CNAME` record for `www` pointing to `izzy-10.github.io`.
4. Tick **Enforce HTTPS** when it is available.
5. In Firebase, add the new domain under Authentication, Settings, Authorized domains, and under the reCAPTCHA key's domains.

### 5. Privacy and deleting data
The Privacy page is in the footer. Replace `privacy@myself.example` in `index.html` with a real address and have the text reviewed. Each person can delete their account and all their data from My Profile.

## Roadmap

- Cloud media library
- Auto-publishing to Instagram, TikTok and other platforms (Telegram works today)
- Analytics
- Creator discovery

## Author

Built by **Sizwe Sicelimpilo Sibiya**, Durban, South Africa.

- GitHub: [Izzy-10](https://github.com/Izzy-10)
- TikTok: [@sizwesibiya7](https://www.tiktok.com/@sizwesibiya7)
