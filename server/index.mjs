import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import mongoSanitize from 'express-mongo-sanitize';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import crypto from 'crypto';
import { readFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 8788;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/aura_and_stone';
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
const CSRF_COOKIE = 'aura_csrf_token';
const CSRF_HEADER = 'X-CSRF-Token';
const hashPassword = (pw) => crypto.createHash('sha256').update(pw).digest('hex');

const app = express();
app.use(helmet());
app.use(cors({ origin: FRONTEND_ORIGIN, credentials: true }));
app.use(cookieParser());
app.use(express.json());
app.use(mongoSanitize());
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 200, // limit each IP
    standardHeaders: true,
    legacyHeaders: false
  })
);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts, please try again later.' }
});
app.use('/api/auth', authLimiter);

// CSRF middleware: validate header vs cookie for state-changing requests
app.use((req, res, next) => {
  if (req.path.startsWith('/api/auth') || req.path.startsWith('/api/csrf')) return next();
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return next();
  const cookieToken = req.cookies?.[CSRF_COOKIE];
  const headerToken = req.get(CSRF_HEADER);
  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return res.status(403).json({ error: 'CSRF validation failed' });
  }
  next();
});

// Endpoint to issue CSRF token from server
app.get('/api/csrf', (req, res) => {
  const token = req.cookies?.[CSRF_COOKIE] || crypto.randomUUID().replace(/-/g, '');
  res.cookie(CSRF_COOKIE, token, {
    httpOnly: false, // client reads it to send header
    sameSite: 'lax',
    secure: req.protocol === 'https'
  });
  res.json({ token, header: CSRF_HEADER, cookie: CSRF_COOKIE });
});

// --- Auth Routes (basic register only) ---
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, passwordHash } = req.body || {};
    if (!name || !email || (!password && !passwordHash)) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: 'User already exists' });
    }
    const userCount = await User.estimatedDocumentCount();
    const role = userCount === 0 ? 'admin' : 'customer';
    const computedHash = passwordHash || hashPassword(password);
    const userDoc = await User.create({
      id: Date.now().toString(),
      name,
      email: email.toLowerCase(),
      role,
      passwordHash: computedHash,
      passwordHistory: [computedHash],
      mfaEnabled: false,
      mfaMethod: 'totp'
    });
    res.status(201).json({
      id: userDoc.id,
      name: userDoc.name,
      email: userDoc.email,
      role: userDoc.role,
      mfaEnabled: userDoc.mfaEnabled,
      mfaMethod: userDoc.mfaMethod
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password, passwordHash } = req.body || {};
    if (!email || (!password && !passwordHash)) {
      return res.status(400).json({ error: 'Missing credentials' });
    }
    const user = await User.findOne({ email: email.toLowerCase() }).lean();
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    const computedHash = passwordHash || hashPassword(password);
    if (computedHash !== user.passwordHash) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      mfaEnabled: user.mfaEnabled,
      mfaMethod: user.mfaMethod,
      mfaSecretEncrypted: user.mfaSecretEncrypted
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Persist MFA secret after setup
app.post('/api/auth/mfa', async (req, res) => {
  try {
    const { email, mfaSecretEncrypted } = req.body || {};
    if (!email || !mfaSecretEncrypted) {
      return res.status(400).json({ error: 'Missing fields' });
    }
    const user = await User.findOneAndUpdate(
      { email: email.toLowerCase() },
      { mfaSecretEncrypted, mfaEnabled: true, mfaMethod: 'totp', updatedAt: new Date() },
      { new: true }
    ).lean();
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Change password
app.post('/api/auth/change-password', async (req, res) => {
  try {
    const { email, currentPasswordHash, newPasswordHash } = req.body || {};
    if (!email || !currentPasswordHash || !newPasswordHash) {
      return res.status(400).json({ error: 'Missing fields' });
    }
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.passwordHash !== currentPasswordHash) {
      return res.status(401).json({ error: 'Current password incorrect' });
    }
    const history = user.passwordHistory || [];
    if (history.includes(newPasswordHash)) {
      return res.status(400).json({ error: 'New password must differ from previous passwords' });
    }
    const updatedHistory = [newPasswordHash, ...history].slice(0, 5);
    user.passwordHash = newPasswordHash;
    user.passwordHistory = updatedHistory;
    user.updatedAt = new Date();
    await user.save();
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// --- Mongoose Models ---
const productSchema = new mongoose.Schema({
  id: String,
  name: String,
  price: Number,
  category: String,
  description: String,
  image: String,
  isNew: Boolean,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const orderSchema = new mongoose.Schema({
  userId: String,
  email: String,
  items: [
    {
      id: String,
      name: String,
      price: Number,
      category: String,
      image: String,
      quantity: Number
    }
  ],
  shipping: {
    firstName: String,
    lastName: String,
    address: String,
    city: String,
    zip: String,
    country: String
  },
  totals: {
    subtotal: Number,
    shipping: Number,
    tax: Number,
    total: Number,
    currency: { type: String, default: 'usd' }
  },
  status: { type: String, default: 'paid' },
  createdAt: { type: Date, default: Date.now }
});

const userSchema = new mongoose.Schema({
  id: String,
  email: { type: String, unique: true },
  name: String,
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
  passwordHash: String,
  passwordHistory: [String],
  mfaEnabled: { type: Boolean, default: false },
  mfaMethod: { type: String, default: 'totp' },
  mfaSecretEncrypted: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const Product = mongoose.model('Product', productSchema);
const Order = mongoose.model('Order', orderSchema);
const User = mongoose.model('User', userSchema);

// --- Routes ---
app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.get('/api/products', async (req, res) => {
  const items = await Product.find({}).sort({ createdAt: -1 }).lean();
  res.json(items);
});

app.post('/api/orders', async (req, res) => {
  try {
    const { email, items, shipping, totals, userId } = req.body || {};
    if (!email || !items || !Array.isArray(items) || items.length === 0 || !shipping || !totals) {
      return res.status(400).json({ error: 'Invalid order payload' });
    }
    const order = await Order.create({ email, items, shipping, totals, userId });
    res.status(201).json({ id: order._id, status: order.status });
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: 'Invalid order payload' });
  }
});

// --- Startup ---
async function start() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  const count = await Product.countDocuments();
  if (count === 0) {
    const productsPath = path.join(__dirname, 'seed-data', 'products.json');
    const data = JSON.parse(await readFile(productsPath, 'utf-8'));
    await Product.insertMany(data);
    console.log(`Seeded ${data.length} products`);
  }

  app.listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
