const dbName = "aura_and_stone";
const database = db.getSiblingDB(dbName);

const now = new Date();

const products = [
  {
    id: "1",
    name: "Obsidian MagSafe Case",
    price: 55,
    category: "Cases",
    description: "Premium full-grain leather case compatible with MagSafe. Develops a unique patina over time.",
    image: "https://images.unsplash.com/photo-1603539278917-8e622eb142b7?q=80&w=1000&auto=format&fit=crop",
    isNew: true
  },
  {
    id: "2",
    name: "Walnut Wireless Stand",
    price: 120,
    category: "Charging",
    description: "Hand-carved walnut wood charging stand. Supports fast wireless charging for phone and earbuds simultaneously.",
    image: "https://images.unsplash.com/photo-1616401776146-2495b2c7e18b?q=80&w=1000&auto=format&fit=crop"
  },
  {
    id: "3",
    name: "Merino Wool Laptop Sleeve",
    price: 85,
    category: "Sleeves",
    description: "Minimalist sleeve made from dense grey merino wool felt with a magnetic leather closure.",
    image: "https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?q=80&w=1000&auto=format&fit=crop"
  },
  {
    id: "4",
    name: "Active Noise Canceling One",
    price: 350,
    category: "Audio",
    description: "High-fidelity over-ear headphones with adaptive noise cancellation and 30-hour battery life.",
    image: "https://images.unsplash.com/photo-1546435770-a3e426bf472b?q=80&w=1000&auto=format&fit=crop"
  },
  {
    id: "5",
    name: "Matte Black Desk Mat",
    price: 45,
    category: "Workspace",
    description: "Vegan leather desk mat that protects your surface and provides a smooth mouse experience.",
    image: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?q=80&w=1000&auto=format&fit=crop",
    isNew: true
  },
  {
    id: "6",
    name: "Titanium Link Bracelet",
    price: 180,
    category: "Wearables",
    description: "Lightweight Grade 2 Titanium link bracelet for smartwatches. Scratch-resistant and hypoallergenic.",
    image: "https://images.unsplash.com/photo-1517420879524-86d64ac2f339?q=80&w=1000&auto=format&fit=crop"
  },
  {
    id: "7",
    name: "GaN Fast Charger 65W",
    price: 60,
    category: "Charging",
    description: "Ultra-compact gallium nitride charger with dual USB-C ports. Powers laptops and phones efficiently.",
    image: "https://images.unsplash.com/photo-1585338107529-13afc5f02586?q=80&w=1000&auto=format&fit=crop"
  },
  {
    id: "8",
    name: "Leather Tech Organizer",
    price: 95,
    category: "Cases",
    description: "Keep cables, dongles, and power banks organized in this structured leather zip pouch.",
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?q=80&w=1000&auto=format&fit=crop"
  },
  {
    id: "9",
    name: "Aluminum Laptop Stand",
    price: 75,
    category: "Workspace",
    description: "Ergonomic aluminum riser for 13-16 inch laptops. Improves airflow and posture.",
    image: "https://images.unsplash.com/photo-1515347619252-60a6bf4fffce?q=80&w=1000&auto=format&fit=crop"
  },
  {
    id: "10",
    name: "Braided Thunderbolt Cable",
    price: 40,
    category: "Charging",
    description: "2-meter nylon braided cable supporting 100W charging and 40Gbps data transfer.",
    image: "https://images.unsplash.com/photo-1602526429514-683e9545dc6d?q=80&w=1000&auto=format&fit=crop"
  },
  {
    id: "11",
    name: "Marble Headphone Stand",
    price: 110,
    category: "Audio",
    description: "Solid white marble base with a black metal arm to display your headphones in style.",
    image: "https://images.unsplash.com/photo-1524678606372-987d11df92b9?q=80&w=1000&auto=format&fit=crop",
    isNew: true
  },
  {
    id: "12",
    name: "Canvas Camera Messenger",
    price: 160,
    category: "Sleeves",
    description: "Waxed canvas messenger bag with padded inserts for mirrorless cameras and tablets.",
    image: "https://images.unsplash.com/photo-1544816155-12df9643f363?q=80&w=1000&auto=format&fit=crop"
  },
  {
    id: "13",
    name: "Ceramic Smart Ring",
    price: 299,
    category: "Wearables",
    description: "Discreet health tracker made from durable zirconia ceramic. Monitors sleep and activity.",
    image: "https://images.unsplash.com/photo-1617042375876-a13e36732a04?q=80&w=1000&auto=format&fit=crop",
    isNew: true
  },
  {
    id: "14",
    name: "Mechanical Keypad",
    price: 89,
    category: "Workspace",
    description: "Hot-swappable mechanical numpad with programmable knob and RGB underglow.",
    image: "https://images.unsplash.com/photo-1587829741301-dc798b91add1?q=80&w=1000&auto=format&fit=crop"
  },
  {
    id: "15",
    name: "Portable SSD Enclosure",
    price: 45,
    category: "Cases",
    description: "Tool-free NVMe aluminum enclosure. Turn your internal drive into a rugged portable SSD.",
    image: "https://images.unsplash.com/photo-1597872250084-3b08297a8e81?q=80&w=1000&auto=format&fit=crop"
  },
  {
    id: "16",
    name: "True Wireless Buds Pro",
    price: 199,
    category: "Audio",
    description: "Studio-quality sound in a compact form factor. Water-resistant with 24-hour case battery.",
    image: "https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?q=80&w=1000&auto=format&fit=crop",
    isNew: true
  }
];

const payload = products.map((product) => ({
  ...product,
  createdAt: now,
  updatedAt: now
}));

database.products.deleteMany({});
database.products.insertMany(payload);

print("Seeded products:", payload.length);
