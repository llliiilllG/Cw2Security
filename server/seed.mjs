import mongoose from 'mongoose';
import { readFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/aura_and_stone';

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

const Product = mongoose.model('Product', productSchema);

async function seed() {
  await mongoose.connect(MONGODB_URI);
  const productsPath = path.join(__dirname, 'seed-data', 'products.json');
  const data = JSON.parse(await readFile(productsPath, 'utf-8'));
  await Product.deleteMany({});
  await Product.insertMany(data);
  console.log(`Seeded ${data.length} products into ${MONGODB_URI}`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
