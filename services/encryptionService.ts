import CryptoJS from 'crypto-js';

// In a real application, this secret key would be stored in a secure environment variable on the SERVER.
// It should NEVER be exposed to the client. We are doing this purely for simulation purposes.
const MOCK_SERVER_SECRET = "aura_stone_secure_master_key_2024";

export const encryptionService = {
  /**
   * Encrypts a string using AES.
   */
  encrypt: (data: string): string => {
    return CryptoJS.AES.encrypt(data, MOCK_SERVER_SECRET).toString();
  },

  /**
   * Decrypts an AES encrypted string.
   */
  decrypt: (ciphertext: string): string => {
    const bytes = CryptoJS.AES.decrypt(ciphertext, MOCK_SERVER_SECRET);
    return bytes.toString(CryptoJS.enc.Utf8);
  },

  /**
   * Hashes a password (one-way).
   * In production, use bcrypt/argon2. We use SHA256 for this demo.
   */
  hashPassword: (password: string): string => {
    return CryptoJS.SHA256(password).toString();
  }
};
