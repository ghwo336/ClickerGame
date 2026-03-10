const { getProviderEnv, getOAuthRedirectUri, isProviderConfigured } = require('./config');

const PROVIDERS = {
  google: {
    id: 'google',
    name: 'Google',
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    profileUrl: 'https://openidconnect.googleapis.com/v1/userinfo',
    scope: 'openid email profile',
    buildAuthParams() {
      const env = getProviderEnv('google');
      return {
        client_id: env.clientId,
        redirect_uri: getOAuthRedirectUri('google'),
        response_type: 'code',
        scope: this.scope,
      };
    },
    buildTokenParams(code) {
      const env = getProviderEnv('google');
      return {
        code,
        client_id: env.clientId,
        client_secret: env.clientSecret,
        redirect_uri: getOAuthRedirectUri('google'),
        grant_type: 'authorization_code',
      };
    },
    async fetchProfile(accessToken) {
      const response = await fetch(this.profileUrl, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      const profile = await response.json();

      if (!response.ok) {
        throw new Error(profile.error_description || 'Google profile request failed');
      }

      return {
        provider: 'google',
        providerUserId: profile.sub,
        email: profile.email || null,
        displayName: profile.name || profile.email || 'Google User',
        avatarUrl: profile.picture || null,
      };
    },
  },
  github: {
    id: 'github',
    name: 'GitHub',
    authUrl: 'https://github.com/login/oauth/authorize',
    tokenUrl: 'https://github.com/login/oauth/access_token',
    profileUrl: 'https://api.github.com/user',
    emailsUrl: 'https://api.github.com/user/emails',
    scope: 'read:user user:email',
    buildAuthParams() {
      const env = getProviderEnv('github');
      return {
        client_id: env.clientId,
        redirect_uri: getOAuthRedirectUri('github'),
        scope: this.scope,
      };
    },
    buildTokenParams(code) {
      const env = getProviderEnv('github');
      return {
        code,
        client_id: env.clientId,
        client_secret: env.clientSecret,
        redirect_uri: getOAuthRedirectUri('github'),
      };
    },
    async fetchProfile(accessToken) {
      const headers = {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'hash-factory',
      };

      const profileResponse = await fetch(this.profileUrl, { headers });
      const profile = await profileResponse.json();

      if (!profileResponse.ok) {
        throw new Error(profile.message || 'GitHub profile request failed');
      }

      const emailsResponse = await fetch(this.emailsUrl, { headers });
      const emails = emailsResponse.ok ? await emailsResponse.json() : [];
      const primaryEmail = Array.isArray(emails)
        ? emails.find((entry) => entry.primary && entry.verified)?.email ||
          emails.find((entry) => entry.verified)?.email ||
          null
        : null;

      return {
        provider: 'github',
        providerUserId: String(profile.id),
        email: primaryEmail,
        displayName: profile.name || profile.login || 'GitHub User',
        avatarUrl: profile.avatar_url || null,
      };
    },
  },
};

function getProvider(providerId) {
  if (!isProviderConfigured(providerId)) {
    return null;
  }

  return PROVIDERS[providerId] || null;
}

module.exports = {
  getProvider,
};
