function parseCookies(headerValue) {
  if (!headerValue) {
    return {};
  }

  return headerValue.split(';').reduce((cookies, part) => {
    const [rawName, ...rest] = part.trim().split('=');
    if (!rawName) {
      return cookies;
    }

    cookies[rawName] = decodeURIComponent(rest.join('=') || '');
    return cookies;
  }, {});
}

function serializeCookie(name, value, options = {}) {
  const pieces = [`${name}=${encodeURIComponent(value)}`];

  if (options.maxAge !== undefined) {
    pieces.push(`Max-Age=${Math.floor(options.maxAge)}`);
  }
  if (options.path) {
    pieces.push(`Path=${options.path}`);
  }
  if (options.httpOnly) {
    pieces.push('HttpOnly');
  }
  if (options.secure) {
    pieces.push('Secure');
  }
  if (options.sameSite) {
    pieces.push(`SameSite=${options.sameSite}`);
  }
  if (options.expires) {
    pieces.push(`Expires=${options.expires.toUTCString()}`);
  }

  return pieces.join('; ');
}

module.exports = {
  parseCookies,
  serializeCookie,
};
