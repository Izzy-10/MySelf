const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { onCall, onRequest, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret, defineString } = require("firebase-functions/params");
const crypto = require("crypto");
const li = require("./linkedin");
const admin = require("firebase-admin");
const nodemailer = require("nodemailer");

admin.initializeApp();

const SMTP_USER = defineSecret("SMTP_USER");
const SMTP_PASS = defineSecret("SMTP_PASS");
const TELEGRAM_BOT_TOKEN = defineSecret("TELEGRAM_BOT_TOKEN");
const LINKEDIN_CLIENT_ID = defineSecret("LINKEDIN_CLIENT_ID");
const LINKEDIN_CLIENT_SECRET = defineSecret("LINKEDIN_CLIENT_SECRET");
/* Set in functions/.env: the exact callback address LinkedIn redirects to, and your website address. */
const LINKEDIN_REDIRECT_URI = defineString("LINKEDIN_REDIRECT_URI");
const SITE_URL = defineString("SITE_URL");

async function sendMail(uid, subject, text, replyTo) {
  const owner = await admin.auth().getUser(uid);
  if (!owner.email) return;
  const transport = nodemailer.createTransport({
    service: "gmail",
    auth: { user: SMTP_USER.value(), pass: SMTP_PASS.value() },
  });
  await transport.sendMail({
    from: `My Self <${SMTP_USER.value()}>`,
    to: owner.email,
    subject,
    text,
    replyTo,
  });
}

/* Email the owner when someone sends a message from their page. */
exports.notifyMessage = onDocumentCreated(
  { document: "profiles/{uid}/messages/{id}", secrets: [SMTP_USER, SMTP_PASS] },
  async (event) => {
    const m = event.data.data();
    await sendMail(
      event.params.uid,
      `New message from ${m.name} on My Self`,
      `${m.name} (${m.email}) wrote:\n\n${m.text}\n\nReply to this email to answer them.`,
      m.email
    );
  }
);

/* Email the owner when someone endorses them (it waits for approval in My Profile). */
exports.notifyEndorsement = onDocumentCreated(
  { document: "profiles/{uid}/endorsements/{id}", secrets: [SMTP_USER, SMTP_PASS] },
  async (event) => {
    const e = event.data.data();
    await sendMail(
      event.params.uid,
      `${e.name} endorsed you on My Self`,
      `${e.name} wrote:\n\n${e.text}\n\nOpen My Profile on My Self to approve or delete it.`
    );
  }
);

/* Every 5 minutes, post any due Telegram posts to the owner's channel. */
exports.publishTelegram = onSchedule(
  { schedule: "every 5 minutes", secrets: [TELEGRAM_BOT_TOKEN] },
  async () => {
    const db = admin.firestore();
    const due = await db
      .collectionGroup("posts")
      .where("plat", "==", "Telegram")
      .where("status", "==", "scheduled")
      .where("at", "<=", Date.now())
      .limit(50)
      .get();

    for (const doc of due.docs) {
      const uid = doc.ref.parent.parent.id;
      await doc.ref.update({ status: "sending" });
      try {
        const cfg = await db.doc(`users/${uid}/settings/telegram`).get();
        const channel = cfg.exists ? cfg.data().channel : "";
        if (!channel) throw new Error("No Telegram channel saved");
        const res = await fetch(
          `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN.value()}/sendMessage`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chat_id: channel, text: doc.data().title }),
          }
        );
        const body = await res.json();
        if (!body.ok) throw new Error(body.description || "Telegram refused the post");
        await doc.ref.update({ status: "sent", error: admin.firestore.FieldValue.delete() });
      } catch (err) {
        await doc.ref.update({ status: "failed", error: String(err.message || err).slice(0, 120) });
      }
    }
  }
);

/* ---------- LinkedIn ---------- */

/* Step 1: the website asks for a LinkedIn sign-in address. The state value ties the answer to this person. */
exports.linkedinAuthUrl = onCall({ secrets: [LINKEDIN_CLIENT_ID] }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Log in first.");
  const state = crypto.randomBytes(24).toString("hex");
  await admin.firestore().doc(`oauthStates/${state}`).set({ uid: request.auth.uid, created: Date.now() });
  return {
    url: li.buildAuthUrl({
      clientId: LINKEDIN_CLIENT_ID.value(),
      redirectUri: LINKEDIN_REDIRECT_URI.value(),
      state,
    }),
  };
});

/* Step 2: LinkedIn sends the person back here. The token is stored where only the server can read it. */
exports.linkedinCallback = onRequest(
  { secrets: [LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET] },
  async (req, res) => {
    const back = (result) =>
      res.redirect(302, `${SITE_URL.value().replace(/\/?$/, "/")}?li=${result}#calendar`);
    const { code, state, error } = req.query;
    if (error || !code || !state) return back("denied");

    const db = admin.firestore();
    const stateRef = db.doc(`oauthStates/${String(state)}`);
    const snap = await stateRef.get();
    await stateRef.delete().catch(() => {});
    if (!snap.exists || Date.now() - snap.data().created > 10 * 60 * 1000) return back("error");
    const uid = snap.data().uid;

    try {
      const token = await li.exchangeCode({
        code: String(code),
        clientId: LINKEDIN_CLIENT_ID.value(),
        clientSecret: LINKEDIN_CLIENT_SECRET.value(),
        redirectUri: LINKEDIN_REDIRECT_URI.value(),
      });
      const profile = await li.fetchProfile(token.accessToken);
      const expiresAt = Date.now() + token.expiresIn * 1000;
      await db.doc(`linkedinTokens/${uid}`).set({ accessToken: token.accessToken, sub: profile.sub, expiresAt });
      await db.doc(`users/${uid}/settings/linkedin`).set({ connected: true, name: profile.name, expiresAt });
      return back("ok");
    } catch (err) {
      console.error("LinkedIn connect failed:", err.message);
      return back("error");
    }
  }
);

/* Disconnect: remove the token and the status. Also called when an account is deleted. */
exports.linkedinDisconnect = onCall(async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Log in first.");
  const db = admin.firestore();
  await db.doc(`linkedinTokens/${request.auth.uid}`).delete();
  await db.doc(`users/${request.auth.uid}/settings/linkedin`).delete();
  return { ok: true };
});

/* Every 5 minutes, post any due LinkedIn posts. A post waits (up to a day) if the login needs renewing. */
/* Downloads an attached file from Cloud Storage and sends it to LinkedIn. Returns the media details for the post. */
async function prepareLinkedInMedia(post, t, uid) {
  const plan = li.planMedia(post.media);
  if (plan.kind === "none") return undefined;
  const owner = `urn:li:person:${t.sub}`;
  const bucket = admin.storage().bucket();
  const ids = [];
  for (const m of plan.files) {
    const path = String(m.path || "");
    if (path.indexOf(`users/${uid}/media/`) !== 0 || path.includes("..")) throw new Error("An attached file has a wrong address.");
    let bytes;
    try {
      [bytes] = await bucket.file(path).download();
    } catch (e) {
      throw new Error(`"${m.name || "A file"}" is no longer in your library. Attach it again.`);
    }
    ids.push(
      plan.kind === "video"
        ? await li.uploadVideo({ accessToken: t.accessToken, owner, bytes })
        : await li.uploadImage({ accessToken: t.accessToken, owner, bytes })
    );
  }
  return { kind: plan.kind, ids, alt: post.title };
}

/* LinkedIn may need a moment to process uploaded media, so try again a couple of times. */
async function postWithRetry(args) {
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      return await li.postToLinkedIn(args);
    } catch (err) {
      last = err;
      if (!args.media || /expired|Reconnect/i.test(err.message)) throw err;
      await new Promise((r) => setTimeout(r, 3000 * (i + 1)));
    }
  }
  throw last;
}

/* Every 5 minutes, post any due LinkedIn posts, with photos or a video when attached.
   A post waits (up to a day) if the login needs renewing. */
exports.publishLinkedIn = onSchedule({ schedule: "every 5 minutes", timeoutSeconds: 540, memory: "1GiB" }, async () => {
  const db = admin.firestore();
  const due = await db
    .collectionGroup("posts")
    .where("plat", "==", "LinkedIn")
    .where("status", "==", "scheduled")
    .where("at", "<=", Date.now())
    .limit(20)
    .get();

  for (const doc of due.docs) {
    const post = doc.data();
    const uid = doc.ref.parent.parent.id;
    const tokenDoc = await db.doc(`linkedinTokens/${uid}`).get();
    const t = tokenDoc.exists ? tokenDoc.data() : null;

    if (!t || t.expiresAt <= Date.now()) {
      const tooLate = Date.now() - post.at > 24 * 60 * 60 * 1000;
      const message = "Reconnect LinkedIn";
      if (tooLate) {
        await doc.ref.update({ status: "failed", error: `${message}. This post missed its time.` });
      } else if (post.error !== `Waiting: ${message}`) {
        await doc.ref.update({ error: `Waiting: ${message}` });
      }
      continue;
    }

    await doc.ref.update({ status: "sending" });
    try {
      const media = await prepareLinkedInMedia(post, t, uid);
      await postWithRetry({ accessToken: t.accessToken, sub: t.sub, text: post.title, media });
      await doc.ref.update({ status: "sent", error: admin.firestore.FieldValue.delete() });
    } catch (err) {
      await doc.ref.update({ status: "failed", error: String(err.message || err).slice(0, 120) });
    }
  }
});
