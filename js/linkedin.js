/* LinkedIn helpers: sign-in URL, token exchange, profile and posting. Plain functions so they can be tested. */
const AUTH_URL = "https://www.linkedin.com/oauth/v2/authorization";
const TOKEN_URL = "https://www.linkedin.com/oauth/v2/accessToken";
const USERINFO_URL = "https://api.linkedin.com/v2/userinfo";
const POSTS_URL = "https://api.linkedin.com/rest/posts";
const IMAGES_URL = "https://api.linkedin.com/rest/images?action=initializeUpload";
const VIDEOS_INIT_URL = "https://api.linkedin.com/rest/videos?action=initializeUpload";
const VIDEOS_FINALIZE_URL = "https://api.linkedin.com/rest/videos?action=finalizeUpload";
const SCOPES = "openid profile w_member_social";
/* LinkedIn dates its API versions (YYYYMM). If LinkedIn retires this one, change it here. */
const API_VERSION = "202611";

/* LinkedIn reads some characters in a post as formatting. Escape them so the text shows as typed.
   "#" is left alone so hashtags still work. */
function escapeCommentary(text) {
  return String(text).replace(/[\\|{}@\[\]()<>*_~]/g, "\\$&");
}

function buildAuthUrl({ clientId, redirectUri, state }) {
  const p = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: redirectUri,
    state,
    scope: SCOPES,
  });
  return `${AUTH_URL}?${p.toString()}`;
}

async function exchangeCode({ code, clientId, clientSecret, redirectUri, fetchFn = fetch }) {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
  });
  const r = await fetchFn(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) {
    throw new Error(j.error_description || j.error || `LinkedIn token error ${r.status}`);
  }
  return { accessToken: j.access_token, expiresIn: Number(j.expires_in) || 5184000 };
}

async function fetchProfile(accessToken, fetchFn = fetch) {
  const r = await fetchFn(USERINFO_URL, { headers: { Authorization: `Bearer ${accessToken}` } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.sub) throw new Error(`LinkedIn profile error ${r.status}`);
  return { sub: j.sub, name: j.name || "" };
}

/* media: { kind: "image" | "multi" | "video", ids: [urn...], alt: "text" } or nothing for a text post */
function buildPostBody({ sub, text, media }) {
  const body = {
    author: `urn:li:person:${sub}`,
    commentary: escapeCommentary(String(text).slice(0, 3000)),
    visibility: "PUBLIC",
    distribution: {
      feedDistribution: "MAIN_FEED",
      targetEntities: [],
      thirdPartyDistributionChannels: [],
    },
    lifecycleState: "PUBLISHED",
    isReshareDisabledByAuthor: false,
  };
  if (media && media.ids && media.ids.length) {
    const alt = String(media.alt || "").slice(0, 120);
    if (media.kind === "video") body.content = { media: { title: alt.slice(0, 60) || "Video", id: media.ids[0] } };
    else if (media.kind === "multi") body.content = { multiImage: { images: media.ids.map((id) => ({ id, altText: alt })) } };
    else body.content = { media: { id: media.ids[0], altText: alt } };
  }
  return body;
}

/* Decides what kind of post the attached files make, or explains why LinkedIn cannot take them.
   LinkedIn: one video, or one photo, or 2 to 20 photos. Photos must be JPG, PNG or GIF. Videos must be MP4. */
function planMedia(list) {
  const files = Array.isArray(list) ? list : [];
  if (!files.length) return { kind: "none" };
  const imgs = files.filter((m) => /^image\//.test(m.type));
  const vids = files.filter((m) => /^video\//.test(m.type));
  if (imgs.length && vids.length) throw new Error("LinkedIn cannot mix photos and videos in one post. Use only photos, or one video.");
  if (vids.length > 1) throw new Error("LinkedIn allows one video per post.");
  if (vids.length) {
    if (vids[0].type !== "video/mp4") throw new Error(`LinkedIn videos must be MP4. "${vids[0].name}" is not.`);
    return { kind: "video", files: vids };
  }
  const bad = imgs.find((m) => !/^image\/(jpeg|png|gif)$/.test(m.type));
  if (bad) throw new Error(`LinkedIn accepts JPG, PNG and GIF photos. "${bad.name}" is not one of those.`);
  if (imgs.length > 20) throw new Error("LinkedIn allows up to 20 photos in one post.");
  return { kind: imgs.length === 1 ? "image" : "multi", files: imgs };
}

function liHeaders(accessToken, version) {
  return {
    Authorization: `Bearer ${accessToken}`,
    "LinkedIn-Version": version,
    "X-Restli-Protocol-Version": "2.0.0",
    "Content-Type": "application/json",
  };
}
async function liJson(res, what) {
  const j = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(res.status === 401 ? "LinkedIn login expired. Reconnect LinkedIn." : j.message || `LinkedIn ${what} error ${res.status}`);
  }
  return j;
}

/* Photo: ask LinkedIn for an upload address, send the bytes, and get back an image URN. */
async function uploadImage({ accessToken, owner, bytes, version = API_VERSION, fetchFn = fetch }) {
  const init = await liJson(
    await fetchFn(IMAGES_URL, { method: "POST", headers: liHeaders(accessToken, version), body: JSON.stringify({ initializeUploadRequest: { owner } }) }),
    "photo upload"
  );
  const v = init.value || {};
  if (!v.uploadUrl || !v.image) throw new Error("LinkedIn did not give a photo upload address.");
  const put = await fetchFn(v.uploadUrl, { method: "PUT", headers: { Authorization: `Bearer ${accessToken}` }, body: bytes });
  if (!put.ok) throw new Error(put.status === 401 ? "LinkedIn login expired. Reconnect LinkedIn." : `LinkedIn photo upload failed (${put.status}).`);
  return v.image;
}

/* Video: LinkedIn splits it into parts of about 4 MB. Send each part, keep each ETag, then finish the upload. */
async function uploadVideo({ accessToken, owner, bytes, version = API_VERSION, fetchFn = fetch }) {
  const init = await liJson(
    await fetchFn(VIDEOS_INIT_URL, {
      method: "POST",
      headers: liHeaders(accessToken, version),
      body: JSON.stringify({ initializeUploadRequest: { owner, fileSizeBytes: bytes.length, uploadCaptions: false, uploadThumbnail: false } }),
    }),
    "video upload"
  );
  const v = init.value || {};
  if (!v.video || !Array.isArray(v.uploadInstructions) || !v.uploadInstructions.length) throw new Error("LinkedIn did not give a video upload address.");
  const ids = [];
  for (const part of v.uploadInstructions) {
    const chunk = bytes.subarray(part.firstByte, part.lastByte + 1);
    const put = await fetchFn(part.uploadUrl, { method: "PUT", headers: { "Content-Type": "application/octet-stream" }, body: chunk });
    if (!put.ok) throw new Error(`LinkedIn video upload failed (${put.status}).`);
    const etag = put.headers.get("etag");
    if (!etag) throw new Error("LinkedIn did not confirm a video part.");
    ids.push(etag.replace(/^"|"$/g, ""));
  }
  await liJson(
    await fetchFn(VIDEOS_FINALIZE_URL, {
      method: "POST",
      headers: liHeaders(accessToken, version),
      body: JSON.stringify({ finalizeUploadRequest: { video: v.video, uploadToken: v.uploadToken || "", uploadedPartIds: ids } }),
    }),
    "video finish"
  );
  return v.video;
}

async function postToLinkedIn({ accessToken, sub, text, media, version = API_VERSION, fetchFn = fetch }) {
  const res = await fetchFn(POSTS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "LinkedIn-Version": version,
      "X-Restli-Protocol-Version": "2.0.0",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(buildPostBody({ sub, text, media })),
  });
  if (res.status !== 201) {
    const j = await res.json().catch(() => ({}));
    throw new Error(
      res.status === 401
        ? "LinkedIn login expired. Reconnect LinkedIn."
        : j.message || `LinkedIn error ${res.status}`
    );
  }
  return res.headers.get("x-restli-id") || "";
}

module.exports = { escapeCommentary, buildAuthUrl, exchangeCode, fetchProfile, buildPostBody, planMedia, uploadImage, uploadVideo, postToLinkedIn, API_VERSION };
