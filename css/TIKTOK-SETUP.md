# TikTok setup for My Self

TikTok posting is not switched on in My Self yet. This guide gets you ready to apply, because TikTok's review is the slow part. Check developers.tiktok.com for the latest rules before you apply, because they change.

## Where things stand

- TikTok posts are **videos or photo carousels**. There are no text-only posts, so My Self needs your videos stored online first (the next build step).
- Until TikTok has reviewed (audited) your app, everything it posts is **private**, only a handful of people can use it per day, and their TikTok accounts must be private too.
- Reviews have been reported to take about **2 to 4 weeks** and ask for a demo video, a privacy policy and proof you own your website.
- TikTok wants apps for a **wide audience**. A tool only for your own or your team's accounts is not accepted, so apply when other creators can use My Self.
- Two ways to post: **draft** (the video goes to the creator's TikTok inbox and they finish it in the app) and **direct post** (My Self publishes after the creator confirms).

## Checklist before you apply

- [ ] A custom domain for the website is easiest. TikTok asks you to prove you own the website address.
- [ ] Privacy page (done) and Terms page (done). Replace `privacy@myself.example` with a real email.
- [ ] A working login so the reviewer can test.
- [ ] An app icon (square) and the app name "My Self".
- [ ] A demo video (script below).

## Register the app

1. Go to developers.tiktok.com, log in, then Manage apps, then Connect an app.
2. Fill in the name, icon, category and description (text below), the website address, and the Privacy and Terms addresses (`https://YOUR-SITE/#privacy` and `#terms`).
3. Add the products **Login Kit** and **Content Posting API**.
4. Request the scopes: `user.info.basic`, `video.upload`, `video.publish`.
5. Add the redirect address of the TikTok callback function (set up in the next build step, for example `https://us-central1-mutation-soon.cloudfunctions.net/tiktokCallback`).
6. Verify your website address as TikTok instructs.
7. While you wait for the review, TikTok's sandbox lets you test with your own account.

## Text to paste

**App description**
My Self is a free planner for South African creators and small brands. Creators plan posts, keep their videos and photos in one library, and publish when they are ready. With TikTok connected, a creator chooses one of their own videos, previews it, adds a title, picks who can watch it and whether comments, duets and stitches are allowed, then confirms before it is sent to their own TikTok account.

**How you use the Content Posting API**
Individual creators post their own original videos to their own accounts. Nothing is sent to TikTok until the creator has previewed the video and confirmed. We do not add watermarks or logos, and we do not copy content from other platforms. We show the post status after sending.

**Why each scope**
- `user.info.basic`: show the connected TikTok account name and picture.
- `video.upload`: send a video to the creator's TikTok inbox as a draft.
- `video.publish`: post a video the creator has confirmed, with the settings they chose.

## Demo video script

Record the screen, with your voice if you like. Show real screens, not slides.

1. Open the website and log in.
2. Open Calendar and scheduling, and tap **Connect TikTok**. Show TikTok's own login and permission page, and approve.
3. Show the connected account name and picture.
4. Choose a video from the media library and show the preview.
5. Show the title, who can watch, comments, duet and stitch options, and the commercial content choice (off by default).
6. Tick the confirmation and tap Post.
7. Show the status ("processing", then done) and the video in TikTok.
8. Show Disconnect TikTok.

## What the post screen must include (TikTok's rules)

When this is built, the TikTok post screen will:
- load the creator's latest TikTok details each time (including whether they can post right now and the longest video allowed),
- show a preview and let the creator edit the title and hashtags,
- offer privacy choices, comment, duet and stitch choices, and a commercial content choice that starts off,
- only send the video after the creator clearly agrees,
- show the status and tell the creator it can take a few minutes to appear.

## Do not

- Do not add watermarks or logos, or post content copied from other platforms.
- Do not put the TikTok client secret in the website or the repo. It goes in Firebase secrets, like the LinkedIn one.
- Do not promise public posting until TikTok has approved the app.
