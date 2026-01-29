export interface Product {
  id: string;
  name: string;
  price: number;
  category: 'Cases' | 'Sleeves' | 'Charging' | 'Audio' | 'Workspace' | 'Wearables';
  description: string;
  image: string;
  isNew?: boolean;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  isError?: boolean;
}

export type SortOption = 'featured' | 'price-low-high' | 'price-high-low';

export type UserRole = 'customer' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  // Profile Customization
  bio?: string;
  phoneNumber?: string;
  // Security
  mfaEnabled?: boolean;
  mfaMethod?: 'totp';
  passwordLastChanged?: string; // ISO Date
  passwordHistory?: string[]; // Array of hashed passwords to prevent reuse
  passwordExpiry?: string; // ISO Date
  mfaPendingSetup?: boolean; // UI hint (not persisted)
  otpauthUrl?: string; // UI hint (not persisted)
  tempSecret?: string; // UI hint (not persisted)
}

export interface LogEntry {
  id: string;
  timestamp: string;
  action: 'LOGIN' | 'REGISTER' | 'LOGOUT' | 'LOGIN_FAILED' | 'MFA_VERIFY' | 'UPDATE_PROFILE' | 'PURCHASE' | 'ADMIN_ACCESS';
  userId?: string;
  details: string;
  ip: string;
}
