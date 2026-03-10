const DEFAULT_DEV_ORIGIN = 'http://localhost:5173';

function readEnv(name) {
  const value = process.env[name];
  return typeof value === 'string' && value.trim() ? value.trim() : '';
}

function stripTrailingSlash(value) {
  return value.replace(/\/+$/, '');
}

function getAppOrigin() {
  const envOrigin = readEnv('APP_ORIGIN') || readEnv('CLIENT_ORIGIN');
  return stripTrailingSlash(envOrigin || DEFAULT_DEV_ORIGIN);
}

function getSessionSecret() {
  return readEnv('SESSION_SECRET');
}

function getDatabaseUrl() {
  return readEnv('DATABASE_URL');
}

function shouldUseSecureCookies() {
  const explicit = readEnv('COOKIE_SECURE');
  if (explicit) {
    return explicit === 'true';
  }

  return getAppOrigin().startsWith('https://');
}

function getDatabaseSsl() {
  const explicit = readEnv('DATABASE_SSL');
  if (!explicit) {
    return false;
  }

  return explicit === 'true' ? { rejectUnauthorized: false } : false;
}

function getProviderEnv(providerId) {
  if (providerId === 'google') {
    return {
      clientId: readEnv('GOOGLE_CLIENT_ID'),
      clientSecret: readEnv('GOOGLE_CLIENT_SECRET'),
    };
  }

  if (providerId === 'github') {
    return {
      clientId: readEnv('GITHUB_CLIENT_ID'),
      clientSecret: readEnv('GITHUB_CLIENT_SECRET'),
    };
  }

  return { clientId: '', clientSecret: '' };
}

function isProviderConfigured(providerId) {
  const provider = getProviderEnv(providerId);
  return Boolean(provider.clientId && provider.clientSecret);
}

function getEnabledProviders() {
  return [
    isProviderConfigured('google') ? { id: 'google', name: 'Google' } : null,
    isProviderConfigured('github') ? { id: 'github', name: 'GitHub' } : null,
  ].filter(Boolean);
}

function isDatabaseConfigured() {
  return Boolean(getDatabaseUrl());
}

function isAuthReady() {
  return Boolean(getSessionSecret() && isDatabaseConfigured() && getEnabledProviders().length > 0);
}

function getOAuthRedirectUri(providerId) {
  return `${getAppOrigin()}/api/auth/${providerId}/callback`;
}

module.exports = {
  getAppOrigin,
  getSessionSecret,
  getDatabaseUrl,
  getDatabaseSsl,
  shouldUseSecureCookies,
  getProviderEnv,
  getEnabledProviders,
  isProviderConfigured,
  isDatabaseConfigured,
  isAuthReady,
  getOAuthRedirectUri,
};
