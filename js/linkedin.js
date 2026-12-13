/* LinkedIn helpers: sign-in URL, token exchange, profile and posting. Plain functions so they can be tested. */
const AUTH_URL = "https://www.linkedin.com/oauth/v2/authorization";
const TOKEN_URL = "https://www.linkedin.com/oauth/v2/accessToken";
const USERINFO_URL = "https://api.linkedin.com/v2/userinfo";
const POSTS_URL = "https://api.linkedin.com/rest/posts";
const SCOPES = "openid profile w_member_social";
/* LinkedIn dates its API versions (YYYYMM). If LinkedIn retires this one, change it here. */
const API_VERSION = "202608";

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

function buildPostBody({ sub, text }) {
  return {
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
}

async function postToLinkedIn({ accessToken, sub, text, version = API_VERSION, fetchFn = fetch }) {
  const res = await fetchFn(POSTS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "LinkedIn-Version": version,
      "X-Restli-Protocol-Version": "2.0.0",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(buildPostBody({ sub, text })),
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

module.exports = { escapeCommentary, buildAuthUrl, exchangeCode, fetchProfile, buildPostBody, postToLinkedIn, API_VERSION };
