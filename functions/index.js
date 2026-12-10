const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { defineSecret } = require("firebase-functions/params");
const admin = require("firebase-admin");
const nodemailer = require("nodemailer");

admin.initializeApp();

const SMTP_USER = defineSecret("SMTP_USER");
const SMTP_PASS = defineSecret("SMTP_PASS");
const TELEGRAM_BOT_TOKEN = defineSecret("TELEGRAM_BOT_TOKEN");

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
