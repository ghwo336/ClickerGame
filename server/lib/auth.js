const crypto = require('crypto');
const { parseCookies, serializeCookie } = require('./cookies');
const { signPayload, verifySignedPayload } = require('./token');
const { shouldUseSecureCookies, getAppOrigin, isAuthReady } = require('./config');
const { getProvider } = require('./oauthProviders');
const { upsertOAuthUser, getUserById } = require('./db');

const SESSION_COOKIE = 'hf_session';
const OAUTH_STATE_COOKIE = 'hf_oauth_state';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
const OAUTH_STATE_TTL_SECONDS = 60 * 10;

function appendCookie(res, cookie) {
  const previous = res.getHeader('Set-Cookie');
  if (!previous) {
    res.setHeader('Set-Cookie', cookie);
    return;
  }

  const next = Array.isArray(previous) ? [...previous, cookie] : [previous, cookie];
  res.setHeader('Set-Cookie', next);
}

function setCookie(res, name, value, overrides = {}) {
  appendCookie(
    res,
    serializeCookie(name, value, {
      httpOnly: true,
      secure: shouldUseSecureCookies(),
      sameSite: 'Lax',
      path: '/',
      ...overrides,
    })
  );
}

function clearCookie(res, name) {
  setCookie(res, name, '', {
    maxAge: 0,
    expires: new Date(0),
  });
}

function getCookie(req, name) {
  const cookies = parseCookies(req.headers.cookie);
  return cookies[name] || null;
}

function buildRedirect(path, params = {}) {
  const url = new URL(path, `${getAppOrigin()}/`);
  for (const [key, value] of Object.entries(params)) {
    if (value) {
      url.searchParams.set(key, value);
    }
  }
  return url.toString();
}

function createSessionToken(userId) {
  return signPayload({
    userId,
    exp: Date.now() + SESSION_TTL_SECONDS * 1000,
  });
}

function readSession(req) {
  const payload = verifySignedPayload(getCookie(req, SESSION_COOKIE));
  if (!payload || payload.exp < Date.now()) {
    return null;
  }

  return {
    userId: payload.userId,
  };
}

function setSessionCookie(res, userId) {
  setCookie(res, SESSION_COOKIE, createSessionToken(userId), {
    maxAge: SESSION_TTL_SECONDS,
  });
}

function clearSessionCookie(res) {
  clearCookie(res, SESSION_COOKIE);
}

function createOAuthState(providerId) {
  return signPayload({
    providerId,
    state: crypto.randomBytes(24).toString('hex'),
    exp: Date.now() + OAUTH_STATE_TTL_SECONDS * 1000,
  });
}

function getOAuthState(req) {
  const payload = verifySignedPayload(getCookie(req, OAUTH_STATE_COOKIE));
  if (!payload || payload.exp < Date.now()) {
    return null;
  }
  return payload;
}

async function exchangeCodeForToken(provider, code) {
  const response = await fetch(provider.tokenUrl, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams(provider.buildTokenParams(code)),
  });

  const data = await response.json();
  if (!response.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || 'OAuth token exchange failed');
  }

  return data.access_token;
}

async function getCurrentUser(req) {
  const session = readSession(req);
  if (!session) {
    return null;
  }

  return getUserById(session.userId);
}

async function requireAuthenticatedUser(req, res, next) {
  const user = await getCurrentUser(req);
  if (!user) {
    clearSessionCookie(res);
    return res.status(401).json({ error: '로그인이 필요합니다.' });
  }

  req.user = user;
  return next();
}

async function startOAuthFlow(req, res) {
  if (!isAuthReady()) {
    return res.redirect(buildRedirect('/', { auth: 'error', message: '소셜 로그인 구성이 완료되지 않았습니다.' }));
  }

  const provider = getProvider(req.params.provider);
  if (!provider) {
    return res.redirect(buildRedirect('/', { auth: 'error', message: '지원하지 않는 로그인 공급자입니다.' }));
  }

  const signedState = createOAuthState(provider.id);
  const statePayload = verifySignedPayload(signedState);

  setCookie(res, OAUTH_STATE_COOKIE, signedState, {
    maxAge: OAUTH_STATE_TTL_SECONDS,
  });

  const authUrl = new URL(provider.authUrl);
  const params = provider.buildAuthParams();
  for (const [key, value] of Object.entries(params)) {
    authUrl.searchParams.set(key, value);
  }
  authUrl.searchParams.set('state', statePayload.state);

  res.redirect(authUrl.toString());
}

async function finishOAuthFlow(req, res) {
  const provider = getProvider(req.params.provider);
  if (!provider) {
    return res.redirect(buildRedirect('/', { auth: 'error', message: '지원하지 않는 로그인입니다.' }));
  }

  const expectedState = getOAuthState(req);
  clearCookie(res, OAUTH_STATE_COOKIE);

  if (!expectedState || expectedState.providerId !== provider.id) {
    return res.redirect(buildRedirect('/', { auth: 'error', message: '로그인 상태가 만료되었습니다.' }));
  }

  if (req.query.state !== expectedState.state || typeof req.query.code !== 'string') {
    return res.redirect(buildRedirect('/', { auth: 'error', message: '로그인 응답이 올바르지 않습니다.' }));
  }

  const accessToken = await exchangeCodeForToken(provider, req.query.code);
  const profile = await provider.fetchProfile(accessToken);
  const user = await upsertOAuthUser(profile);

  setSessionCookie(res, user.id);
  res.redirect(buildRedirect('/', { auth: 'success' }));
}

module.exports = {
  getCurrentUser,
  requireAuthenticatedUser,
  startOAuthFlow,
  finishOAuthFlow,
  clearSessionCookie,
};
