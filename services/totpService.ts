import CryptoJS from 'crypto-js';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const DEFAULT_PERIOD = 30;
const DEFAULT_DIGITS = 6;

const bytesToWordArray = (bytes: Uint8Array) => {
  const words: number[] = [];
  for (let i = 0; i < bytes.length; i += 1) {
    words[i >>> 2] |= bytes[i] << (24 - (i % 4) * 8);
  }
  return CryptoJS.lib.WordArray.create(words, bytes.length);
};

const wordArrayToBytes = (wordArray: CryptoJS.lib.WordArray) => {
  const { words, sigBytes } = wordArray;
  const bytes = new Uint8Array(sigBytes);
  for (let i = 0; i < sigBytes; i += 1) {
    bytes[i] = (words[i >>> 2] >>> (24 - (i % 4) * 8)) & 0xff;
  }
  return bytes;
};

const base32Encode = (bytes: Uint8Array) => {
  let bits = 0;
  let value = 0;
  let output = '';

  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;

    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
};

const base32Decode = (input: string) => {
  const cleaned = input
    .toUpperCase()
    .replace(/=+$/g, '')
    .replace(/[^A-Z2-7]/g, '');

  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (const char of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) {
      continue;
    }

    value = (value << 5) | idx;
    bits += 5;

    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return new Uint8Array(bytes);
};

const intToBytes = (counter: number) => {
  const bytes = new Uint8Array(8);
  let value = counter;

  for (let i = 7; i >= 0; i -= 1) {
    bytes[i] = value & 0xff;
    value = Math.floor(value / 256);
  }

  return bytes;
};

const generateTotp = (secret: string, time: number, period: number, digits: number) => {
  const keyBytes = base32Decode(secret);
  const counter = Math.floor(time / 1000 / period);
  const counterBytes = intToBytes(counter);

  const hmac = CryptoJS.HmacSHA1(
    bytesToWordArray(counterBytes),
    bytesToWordArray(keyBytes)
  );
  const hmacBytes = wordArrayToBytes(hmac);

  const offset = hmacBytes[hmacBytes.length - 1] & 0x0f;
  const binary =
    ((hmacBytes[offset] & 0x7f) << 24) |
    ((hmacBytes[offset + 1] & 0xff) << 16) |
    ((hmacBytes[offset + 2] & 0xff) << 8) |
    (hmacBytes[offset + 3] & 0xff);

  const otp = (binary % 10 ** digits).toString().padStart(digits, '0');
  return otp;
};

export const totpService = {
  generateSecret(bytes = 20): string {
    const buffer = new Uint8Array(bytes);
    crypto.getRandomValues(buffer);
    return base32Encode(buffer);
  },

  buildOtpauthUrl(options: { secret: string; accountName: string; issuer: string }) {
    const issuer = encodeURIComponent(options.issuer);
    const account = encodeURIComponent(options.accountName);
    const label = `${issuer}:${account}`;

    return `otpauth://totp/${label}?secret=${options.secret}&issuer=${issuer}&period=${DEFAULT_PERIOD}&digits=${DEFAULT_DIGITS}`;
  },

  verify(code: string, secret: string, window = 1): boolean {
    const trimmed = code.trim();
    if (!/^[0-9]{6}$/.test(trimmed)) {
      return false;
    }

    const now = Date.now();
    for (let offset = -window; offset <= window; offset += 1) {
      const time = now + offset * DEFAULT_PERIOD * 1000;
      if (generateTotp(secret, time, DEFAULT_PERIOD, DEFAULT_DIGITS) === trimmed) {
        return true;
      }
    }

    return false;
  }
};
