// Lightweight CSRF token helper for a SPA to attach tokens to outbound requests.
// In a real app the server must validate the token found in the cookie against the header.

const CSRF_COOKIE = 'aura_csrf_token';
const CSRF_HEADER = 'X-CSRF-Token';

const randomToken = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID().replace(/-/g, '');
  }
  // Fallback: simple random string
  return Array.from({ length: 32 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join('');
};

const getCookie = (name: string): string | null => {
  const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : null;
};

const setCookie = (name: string, value: string) => {
  // SameSite=Lax prevents most CSRF on top-level navigation. Secure is recommended when served over HTTPS.
  document.cookie = `${name}=${encodeURIComponent(
    value
  )}; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
};

export const csrfService = {
  headerName: CSRF_HEADER,

  ensureToken(): string {
    let token = getCookie(CSRF_COOKIE);
    if (!token) {
      token = randomToken();
      setCookie(CSRF_COOKIE, token);
    }
    return token;
  },

  getHeader(): Record<string, string> {
    const token = this.ensureToken();
    return { [CSRF_HEADER]: token };
  },

  // For client-side mock validation; real validation must happen on the server.
  validate(headerToken?: string | null): boolean {
    const cookieToken = getCookie(CSRF_COOKIE);
    return Boolean(cookieToken && headerToken && cookieToken === headerToken);
  }
};
