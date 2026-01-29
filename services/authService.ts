import { User } from '../types';
import { loggerService } from './loggerService';
import { encryptionService } from './encryptionService';
import { totpService } from './totpService';
import { csrfService } from './csrfService';

// Mock database keys for localStorage
const USERS_KEY = 'aura_users_db';
const SESSION_KEY = 'aura_session_token';
const ATTEMPTS_KEY = 'aura_login_attempts';

// Security Config
const MAX_ATTEMPTS = 5;
const LOCKOUT_TIME = 2 * 60 * 1000; // 2 minutes
const PASSWORD_HISTORY_LIMIT = 3;
const PASSWORD_EXPIRY_DAYS = 90;
const SESSION_EXPIRY_MS = 30 * 60 * 1000; // 30 mins inactivity

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

interface LoginResponse {
  user?: User;
  mfaRequired?: boolean;
  mfaPendingSetup?: boolean;
  otpauthUrl?: string;
  tempSecret?: string;
}

interface StoredUser extends Omit<User, 'passwordHistory'> {
  passwordHash: string; // Storing hash, not plain text
  passwordHistory: string[];
  encryptedData: string; // Encrypted bio/phone
  mfaSecretEncrypted?: string;
  mfaTempSecretEncrypted?: string;
  mfaTempCreatedAt?: string;
  paymentSecretEncrypted?: string;
  paymentTempSecretEncrypted?: string;
  paymentTempCreatedAt?: string;
}

export const authService = {
  /**
   * Validate Password Complexity
   */
  validatePassword(password: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    if (password.length < 8) errors.push("At least 8 characters");
    if (!/[A-Z]/.test(password)) errors.push("One uppercase letter");
    if (!/[a-z]/.test(password)) errors.push("One lowercase letter");
    if (!/\d/.test(password)) errors.push("One number");
    if (!/[@$!%*?&]/.test(password)) errors.push("One special character (@$!%*?&)");
    
    return { isValid: errors.length === 0, errors };
  },

  /**
   * Log in a user with brute-force protection and session fixation protection
   */
  async login(email: string, password: string): Promise<LoginResponse> {
    await delay(800);
    const normalizedEmail = email.toLowerCase();

    // 1. Check Brute Force Lockout
    this.checkLockout(normalizedEmail);

    // Try backend first
    let backendUser: StoredUser | undefined;
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...csrfService.getHeader() },
        body: JSON.stringify({ email: normalizedEmail, passwordHash: encryptionService.hashPassword(password) })
      });
      if (res.ok) {
        const data = await res.json();
        backendUser = { ...data, passwordHash: encryptionService.hashPassword(password) };
        // Sync local cache for offline flows
        const cacheStr = localStorage.getItem(USERS_KEY);
        const cache: StoredUser[] = cacheStr ? JSON.parse(cacheStr) : [];
        const idx = cache.findIndex(u => u.email === backendUser!.email);
        if (idx !== -1) cache[idx] = { ...cache[idx], ...backendUser };
        else cache.push({ ...backendUser, passwordHistory: [backendUser.passwordHash!], encryptedData: encryptionService.encrypt(JSON.stringify({ bio: '', phoneNumber: '' })) });
        localStorage.setItem(USERS_KEY, JSON.stringify(cache));
      }
    } catch (e) {
      console.warn('Backend login failed, falling back to local:', e);
    }

    const usersStr = localStorage.getItem(USERS_KEY);
    const users: StoredUser[] = usersStr ? JSON.parse(usersStr) : [];
    
    // 2. Find user (simulating DB lookup)
    const storedUser = backendUser || users.find(u => u.email.toLowerCase() === normalizedEmail);
    
    // 3. Verify Hash
    const inputHash = encryptionService.hashPassword(password);
    
    if (!backendUser) {
      if (!storedUser || storedUser.passwordHash !== inputHash) {
        this.recordFailedAttempt(normalizedEmail);
        loggerService.log('LOGIN_FAILED', `Failed login attempt for ${email}`);
        throw new Error('Invalid email or password');
      }
    }

    // 4. Check Password Expiry
    if (storedUser.passwordExpiry && new Date(storedUser.passwordExpiry) < new Date()) {
       throw new Error("Password expired. Please reset your password.");
    }

    // 5. Clear failed attempts on success
    this.clearAttempts(normalizedEmail);

    // 7. Enforce MFA: if not configured, create a temp secret and require setup; else require OTP
    if (!storedUser.mfaSecretEncrypted) {
      // Auto-initiate MFA setup for first successful login
      const setup = await this.beginTotpSetup(storedUser.id);
      return { mfaRequired: true, user: { ...this.mapStoredToUser(storedUser), mfaPendingSetup: true, otpauthUrl: setup.otpauthUrl, tempSecret: setup.secret } as any };
    } else {
      loggerService.log('LOGIN', `Credentials valid, MFA required for ${storedUser.id}`, storedUser.id);
      return { mfaRequired: true, user: this.mapStoredToUser(storedUser) };
    }
    
    // 8. Success - Create Secure Session
    return this.createSession(storedUser);
  },

  /**
   * Verify MFA Token
   */
  async verifyMfa(email: string, code: string): Promise<User> {
    await delay(600);

    const usersStr = localStorage.getItem(USERS_KEY);
    const users: StoredUser[] = usersStr ? JSON.parse(usersStr) : [];
    const storedUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());

    if (!storedUser) throw new Error("User not found");
    if (!storedUser.mfaSecretEncrypted) throw new Error("MFA is not configured.");

    const secret = encryptionService.decrypt(storedUser.mfaSecretEncrypted);
    if (!totpService.verify(code, secret)) {
      loggerService.log('MFA_VERIFY', `Invalid MFA code for ${email}`);
      throw new Error("Invalid verification code");
    }

    loggerService.log('MFA_VERIFY', `MFA success for ${storedUser.id}`, storedUser.id);
    return this.createSession(storedUser).then(res => res.user!);
  },

  async createSession(storedUser: StoredUser): Promise<LoginResponse> {
    const user = this.mapStoredToUser(storedUser);
    
    // Session Fixation Protection: Generate a new random session ID
    const sessionId = encryptionService.hashPassword(Date.now().toString() + Math.random().toString());
    
    const sessionData = {
        userId: user.id,
        token: sessionId,
        expiry: Date.now() + SESSION_EXPIRY_MS,
        role: user.role
    };

    // Store session securely (Mocking HTTPOnly cookie)
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionData));
    
    loggerService.log('LOGIN', `Session created for ${user.id} [Role: ${user.role}]`, user.id);
    return { user };
  },

  async register(name: string, email: string, password: string): Promise<LoginResponse> {
    await delay(800);
    const normalizedEmail = email.toLowerCase();
    
    // Check complexity
    const complexity = this.validatePassword(password);
    if (!complexity.isValid) {
        throw new Error("Password too weak: " + complexity.errors.join(", "));
    }

    const usersStr = localStorage.getItem(USERS_KEY);
    const users: StoredUser[] = usersStr ? JSON.parse(usersStr) : [];

    if (users.find(u => u.email.toLowerCase() === normalizedEmail)) {
      throw new Error('User already exists with this email');
    }

    const passwordHash = encryptionService.hashPassword(password);
    
    // Set expiry date
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + PASSWORD_EXPIRY_DAYS);

    // Initial Role Assignment (First user is admin for demo, else customer)
    const role = users.length === 0 ? 'admin' : 'customer';

    const newUser: StoredUser = {
      id: Date.now().toString(), 
      name, 
      email: normalizedEmail,
      role,
      passwordHash,
      passwordHistory: [passwordHash],
      passwordLastChanged: new Date().toISOString(),
      passwordExpiry: expiryDate.toISOString(),
      mfaEnabled: false,
      mfaMethod: 'totp',
      encryptedData: encryptionService.encrypt(JSON.stringify({ bio: '', phoneNumber: '' }))
    };
    
    users.push(newUser);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    
    loggerService.log('REGISTER', `New registration: ${normalizedEmail}`, newUser.id);

    // Persist to backend DB (best effort)
    try {
      await fetch('/api/auth/register', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...csrfService.getHeader() },
        body: JSON.stringify({ name, email: normalizedEmail, passwordHash })
      });
    } catch (e) {
      console.warn('Backend register failed (stored locally):', e);
    }

    // Immediately force MFA setup on first login
    const setup = await this.beginTotpSetup(newUser.id);
    return {
      mfaRequired: true,
      mfaPendingSetup: true,
      otpauthUrl: setup.otpauthUrl,
      tempSecret: setup.secret,
      user: this.mapStoredToUser(newUser)
    };
  },

  async beginTotpSetup(userId: string): Promise<{ secret: string; otpauthUrl: string }> {
    await delay(200);
    const usersStr = localStorage.getItem(USERS_KEY);
    const users: StoredUser[] = usersStr ? JSON.parse(usersStr) : [];
    const index = users.findIndex(u => u.id === userId);

    if (index === -1) throw new Error("User not found");

    const secret = totpService.generateSecret();
    const otpauthUrl = totpService.buildOtpauthUrl({
      secret,
      accountName: users[index].email,
      issuer: 'Aura & Stone'
    });

    users[index] = {
      ...users[index],
      mfaMethod: 'totp',
      mfaTempSecretEncrypted: encryptionService.encrypt(secret),
      mfaTempCreatedAt: new Date().toISOString()
    };

    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    return { secret, otpauthUrl };
  },

  async confirmTotpSetup(userId: string, code: string): Promise<User> {
    await delay(300);
    const usersStr = localStorage.getItem(USERS_KEY);
    const users: StoredUser[] = usersStr ? JSON.parse(usersStr) : [];
    const index = users.findIndex(u => u.id === userId);

    if (index === -1) throw new Error("User not found");

    const tempEncrypted = users[index].mfaTempSecretEncrypted;
    if (!tempEncrypted) throw new Error("No pending MFA setup found.");

    const secret = encryptionService.decrypt(tempEncrypted);
    if (!totpService.verify(code, secret)) {
      throw new Error("Invalid verification code");
    }

    users[index] = {
      ...users[index],
      mfaEnabled: true,
      mfaMethod: 'totp',
      mfaSecretEncrypted: encryptionService.encrypt(secret),
      mfaTempSecretEncrypted: undefined,
      mfaTempCreatedAt: undefined
    };

    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    loggerService.log('UPDATE_PROFILE', 'MFA enabled', userId);

    try {
      await fetch('/api/auth/mfa', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...csrfService.getHeader() },
        body: JSON.stringify({ email: users[index].email, mfaSecretEncrypted: users[index].mfaSecretEncrypted })
      });
    } catch (e) {
      console.warn('Backend MFA save failed (kept locally):', e);
    }

    return this.mapStoredToUser(users[index]);
  },

  async disableMfa(userId: string): Promise<User> {
    await delay(200);
    const usersStr = localStorage.getItem(USERS_KEY);
    const users: StoredUser[] = usersStr ? JSON.parse(usersStr) : [];
    const index = users.findIndex(u => u.id === userId);

    if (index === -1) throw new Error("User not found");

    users[index] = {
      ...users[index],
      mfaEnabled: false,
      mfaSecretEncrypted: undefined,
      mfaTempSecretEncrypted: undefined,
      mfaTempCreatedAt: undefined
    };

    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    loggerService.log('UPDATE_PROFILE', 'MFA disabled', userId);

    return this.mapStoredToUser(users[index]);
  },

  async verifyPaymentTotp(userId: string, code: string): Promise<void> {
    await delay(200);
    const usersStr = localStorage.getItem(USERS_KEY);
    const users: StoredUser[] = usersStr ? JSON.parse(usersStr) : [];
    const storedUser = users.find(u => u.id === userId);
    if (!storedUser || !storedUser.paymentSecretEncrypted) {
      throw new Error("Payment verification is not set up. Please generate the QR and verify first.");
    }
    const secret = encryptionService.decrypt(storedUser.paymentSecretEncrypted);
    if (!totpService.verify(code, secret)) {
      throw new Error("Invalid verification code.");
    }
  },

  async beginPaymentTotp(userId: string): Promise<{ secret: string; otpauthUrl: string }> {
    await delay(200);
    const usersStr = localStorage.getItem(USERS_KEY);
    const users: StoredUser[] = usersStr ? JSON.parse(usersStr) : [];
    const index = users.findIndex(u => u.id === userId);
    if (index === -1) throw new Error("User not found");

    // If payment secret already exists, reuse it to keep the same QR/code
    if (users[index].paymentSecretEncrypted) {
      const existingSecret = encryptionService.decrypt(users[index].paymentSecretEncrypted);
      return {
        secret: existingSecret,
        otpauthUrl: totpService.buildOtpauthUrl({
          secret: existingSecret,
          accountName: users[index].email,
          issuer: 'Aura & Stone Payments'
        })
      };
    }

    const secret = totpService.generateSecret();
    const otpauthUrl = totpService.buildOtpauthUrl({
      secret,
      accountName: users[index].email,
      issuer: 'Aura & Stone Payments'
    });

    users[index] = {
      ...users[index],
      paymentTempSecretEncrypted: encryptionService.encrypt(secret),
      paymentTempCreatedAt: new Date().toISOString()
    };
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    return { secret, otpauthUrl };
  },

  async confirmPaymentTotpSetup(userId: string, code: string): Promise<void> {
    await delay(200);
    const usersStr = localStorage.getItem(USERS_KEY);
    const users: StoredUser[] = usersStr ? JSON.parse(usersStr) : [];
    const index = users.findIndex(u => u.id === userId);
    if (index === -1) throw new Error("User not found");

    const tempSecretEnc = users[index].paymentTempSecretEncrypted;
    if (!tempSecretEnc) {
      throw new Error("No payment QR generated. Please generate again.");
    }

    const secret = encryptionService.decrypt(tempSecretEnc);
    if (!totpService.verify(code, secret)) {
      throw new Error("Invalid verification code.");
    }

    users[index] = {
      ...users[index],
      paymentSecretEncrypted: encryptionService.encrypt(secret),
      paymentTempSecretEncrypted: undefined,
      paymentTempCreatedAt: undefined
    };
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  },

  async logout(): Promise<void> {
    await delay(300);
    const currentUser = await this.getCurrentUser();
    if (currentUser) {
        loggerService.log('LOGOUT', `User logged out`, currentUser.id);
    }
    localStorage.removeItem(SESSION_KEY);
  },

  async getCurrentUser(): Promise<User | null> {
    await delay(100); 
    const sessionStr = localStorage.getItem(SESSION_KEY);
    if (!sessionStr) return null;
    
    const session = JSON.parse(sessionStr);
    
    // Check Session Expiry
    if (Date.now() > session.expiry) {
        localStorage.removeItem(SESSION_KEY);
        return null;
    }

    // Refresh Session Expiry (Sliding Window)
    session.expiry = Date.now() + SESSION_EXPIRY_MS;
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));

    const usersStr = localStorage.getItem(USERS_KEY);
    const users: StoredUser[] = usersStr ? JSON.parse(usersStr) : [];
    const storedUser = users.find(u => u.id === session.userId);

    return storedUser ? this.mapStoredToUser(storedUser) : null;
  },

  async getAllUsers(): Promise<User[]> {
    // Admin only method (in real app, this endpoint would verify admin token)
    await delay(500);
    const usersStr = localStorage.getItem(USERS_KEY);
    const storedUsers: StoredUser[] = usersStr ? JSON.parse(usersStr) : [];
    return storedUsers.map(u => this.mapStoredToUser(u));
  },

  async updateProfile(userId: string, updates: Partial<User>): Promise<User> {
    await delay(500);
    const usersStr = localStorage.getItem(USERS_KEY);
    let users: StoredUser[] = usersStr ? JSON.parse(usersStr) : [];
    
    const index = users.findIndex(u => u.id === userId);
    if (index === -1) throw new Error("User not found");

    const currentUser = users[index];

    // Handle PII Encryption
    let currentEncrypted = JSON.parse(encryptionService.decrypt(currentUser.encryptedData));
    
    if (updates.bio !== undefined) currentEncrypted.bio = updates.bio;
    if (updates.phoneNumber !== undefined) currentEncrypted.phoneNumber = updates.phoneNumber;

    users[index] = { 
        ...currentUser,
        name: updates.name || currentUser.name,
        mfaEnabled: updates.mfaEnabled !== undefined ? updates.mfaEnabled : currentUser.mfaEnabled,
        encryptedData: encryptionService.encrypt(JSON.stringify(currentEncrypted))
    };

    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    loggerService.log('UPDATE_PROFILE', `Profile updated`, userId);
    
    return this.mapStoredToUser(users[index]);
  },

  async changePassword(email: string, currentPassword: string, newPassword: string): Promise<void> {
    const currentHash = encryptionService.hashPassword(currentPassword);
    const newHash = encryptionService.hashPassword(newPassword);

    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...csrfService.getHeader() },
        body: JSON.stringify({ email, currentPasswordHash: currentHash, newPasswordHash: newHash })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Password change failed');
      }
    } catch (e:any) {
      throw new Error(e.message || 'Password change failed');
    }

    // Update local cache
    const usersStr = localStorage.getItem(USERS_KEY);
    let users: StoredUser[] = usersStr ? JSON.parse(usersStr) : [];
    const idx = users.findIndex(u => u.email === email.toLowerCase());
    if (idx !== -1) {
      const history = users[idx].passwordHistory || [];
      users[idx] = {
        ...users[idx],
        passwordHash: newHash,
        passwordHistory: [newHash, ...history].slice(0, 5),
        passwordLastChanged: new Date().toISOString()
      };
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }
  },

  // --- Helper Methods ---

  mapStoredToUser(stored: StoredUser): User {
      // Decrypt PII on the fly when accessing user object
      let decrypted = { bio: '', phoneNumber: '' };
      try {
          decrypted = JSON.parse(encryptionService.decrypt(stored.encryptedData));
      } catch (e) { console.error("Decryption failed", e); }

      return {
          id: stored.id,
          name: stored.name,
          email: stored.email,
          role: stored.role,
          mfaEnabled: stored.mfaEnabled,
          mfaMethod: stored.mfaMethod || 'totp',
          passwordLastChanged: stored.passwordLastChanged,
          passwordExpiry: stored.passwordExpiry,
          passwordHistory: stored.passwordHistory,
          bio: decrypted.bio,
          phoneNumber: decrypted.phoneNumber
      };
  },

  checkLockout(email: string) {
    const attemptsStr = localStorage.getItem(ATTEMPTS_KEY);
    const attempts = attemptsStr ? JSON.parse(attemptsStr) : {};
    const userAttempts = attempts[email];

    if (userAttempts) {
      if (userAttempts.count >= MAX_ATTEMPTS) {
        const timePassed = Date.now() - userAttempts.lastAttempt;
        if (timePassed < LOCKOUT_TIME) {
          const remaining = Math.ceil((LOCKOUT_TIME - timePassed) / 1000);
          loggerService.log('LOGIN_FAILED', `Brute force lockout active for ${email}`);
          throw new Error(`Account temporarily locked due to too many failed attempts. Try again in ${remaining} seconds.`);
        } else {
          this.clearAttempts(email);
        }
      }
    }
  },

  recordFailedAttempt(email: string) {
    const attemptsStr = localStorage.getItem(ATTEMPTS_KEY);
    const attempts = attemptsStr ? JSON.parse(attemptsStr) : {};
    
    if (!attempts[email]) {
      attempts[email] = { count: 0, lastAttempt: Date.now() };
    }
    
    attempts[email].count += 1;
    attempts[email].lastAttempt = Date.now();
    localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(attempts));
  },

  clearAttempts(email: string) {
    const attemptsStr = localStorage.getItem(ATTEMPTS_KEY);
    if (!attemptsStr) return;
    const attempts = JSON.parse(attemptsStr);
    if (attempts[email]) {
      delete attempts[email];
      localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(attempts));
    }
  }
};
