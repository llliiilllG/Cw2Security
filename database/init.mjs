const dbName = "aura_and_stone";
const database = db.getSiblingDB(dbName);

const categories = ["Cases", "Sleeves", "Charging", "Audio", "Workspace", "Wearables"];
const userRoles = ["customer", "admin"];
const logActions = [
  "LOGIN",
  "REGISTER",
  "LOGOUT",
  "LOGIN_FAILED",
  "MFA_VERIFY",
  "UPDATE_PROFILE",
  "PURCHASE",
  "ADMIN_ACCESS"
];
const orderStatuses = ["pending", "paid", "fulfilled", "cancelled", "refunded"];
const paymentStatuses = ["pending", "succeeded", "failed", "refunded"];
const chatRoles = ["user", "model"];
const mfaMethods = ["totp"];

function ensureCollection(name, schema) {
  const existing = database.getCollectionNames();
  if (!existing.includes(name)) {
    database.createCollection(name, {
      validator: { $jsonSchema: schema },
      validationLevel: "moderate"
    });
  } else {
    database.runCommand({
      collMod: name,
      validator: { $jsonSchema: schema },
      validationLevel: "moderate"
    });
  }
}

const productSchema = {
  bsonType: "object",
  required: ["id", "name", "price", "category", "description", "image", "createdAt", "updatedAt"],
  properties: {
    id: { bsonType: "string" },
    name: { bsonType: "string" },
    price: { bsonType: ["double", "int", "long", "decimal"] },
    category: { enum: categories },
    description: { bsonType: "string" },
    image: { bsonType: "string" },
    isNew: { bsonType: "bool" },
    createdAt: { bsonType: "date" },
    updatedAt: { bsonType: "date" }
  }
};

const userSchema = {
  bsonType: "object",
  required: ["id", "email", "name", "role", "passwordHash", "createdAt", "updatedAt"],
  properties: {
    id: { bsonType: "string" },
    email: { bsonType: "string" },
    name: { bsonType: "string" },
    role: { enum: userRoles },
    bio: { bsonType: ["string", "null"] },
    phoneNumber: { bsonType: ["string", "null"] },
    mfaEnabled: { bsonType: "bool" },
    mfaMethod: { enum: mfaMethods },
    mfaSecretEncrypted: { bsonType: ["string", "null"] },
    mfaTempSecretEncrypted: { bsonType: ["string", "null"] },
    mfaTempCreatedAt: { bsonType: ["date", "null"] },
    passwordLastChanged: { bsonType: ["date", "null"] },
    passwordHistory: {
      bsonType: "array",
      items: { bsonType: "string" }
    },
    passwordExpiry: { bsonType: ["date", "null"] },
    passwordHash: { bsonType: "string" },
    createdAt: { bsonType: "date" },
    updatedAt: { bsonType: "date" }
  }
};

const authSessionSchema = {
  bsonType: "object",
  required: ["userId", "tokenHash", "expiresAt", "createdAt"],
  properties: {
    userId: { bsonType: "string" },
    tokenHash: { bsonType: "string" },
    sessionId: { bsonType: "string" },
    ip: { bsonType: "string" },
    userAgent: { bsonType: "string" },
    createdAt: { bsonType: "date" },
    lastSeenAt: { bsonType: "date" },
    expiresAt: { bsonType: "date" }
  }
};

const loginAttemptSchema = {
  bsonType: "object",
  required: ["email", "count", "lastAttemptAt", "createdAt", "updatedAt"],
  properties: {
    email: { bsonType: "string" },
    count: { bsonType: ["int", "long"] },
    lastAttemptAt: { bsonType: "date" },
    lockUntil: { bsonType: ["date", "null"] },
    ip: { bsonType: ["string", "null"] },
    createdAt: { bsonType: "date" },
    updatedAt: { bsonType: "date" }
  }
};

const cartItemSchema = {
  bsonType: "object",
  required: ["id", "name", "price", "category", "image", "quantity"],
  properties: {
    id: { bsonType: "string" },
    name: { bsonType: "string" },
    price: { bsonType: ["double", "int", "long", "decimal"] },
    category: { enum: categories },
    description: { bsonType: ["string", "null"] },
    image: { bsonType: "string" },
    isNew: { bsonType: "bool" },
    quantity: { bsonType: ["int", "long"] }
  }
};

const cartSchema = {
  bsonType: "object",
  required: ["items", "currency", "createdAt", "updatedAt"],
  properties: {
    id: { bsonType: "string" },
    userId: { bsonType: ["string", "null"] },
    sessionId: { bsonType: ["string", "null"] },
    items: {
      bsonType: "array",
      items: cartItemSchema
    },
    currency: { bsonType: "string" },
    totals: {
      bsonType: "object",
      properties: {
        subtotal: { bsonType: ["double", "int", "long", "decimal"] },
        shipping: { bsonType: ["double", "int", "long", "decimal"] },
        tax: { bsonType: ["double", "int", "long", "decimal"] },
        total: { bsonType: ["double", "int", "long", "decimal"] }
      }
    },
    createdAt: { bsonType: "date" },
    updatedAt: { bsonType: "date" }
  }
};

const orderSchema = {
  bsonType: "object",
  required: [
    "id",
    "email",
    "items",
    "status",
    "shipping",
    "totals",
    "createdAt",
    "updatedAt"
  ],
  properties: {
    id: { bsonType: "string" },
    userId: { bsonType: ["string", "null"] },
    email: { bsonType: "string" },
    status: { enum: orderStatuses },
    items: {
      bsonType: "array",
      items: cartItemSchema
    },
    shipping: {
      bsonType: "object",
      required: ["firstName", "lastName", "address", "city", "zip", "country"],
      properties: {
        firstName: { bsonType: "string" },
        lastName: { bsonType: "string" },
        address: { bsonType: "string" },
        city: { bsonType: "string" },
        zip: { bsonType: "string" },
        country: { bsonType: "string" }
      }
    },
    totals: {
      bsonType: "object",
      required: ["subtotal", "shipping", "tax", "total", "currency"],
      properties: {
        subtotal: { bsonType: ["double", "int", "long", "decimal"] },
        shipping: { bsonType: ["double", "int", "long", "decimal"] },
        tax: { bsonType: ["double", "int", "long", "decimal"] },
        total: { bsonType: ["double", "int", "long", "decimal"] },
        currency: { bsonType: "string" }
      }
    },
    payment: {
      bsonType: "object",
      properties: {
        provider: { bsonType: "string" },
        status: { enum: paymentStatuses },
        transactionId: { bsonType: "string" },
        amount: { bsonType: ["double", "int", "long", "decimal"] },
        currency: { bsonType: "string" },
        processedAt: { bsonType: "date" }
      }
    },
    createdAt: { bsonType: "date" },
    updatedAt: { bsonType: "date" }
  }
};

const activityLogSchema = {
  bsonType: "object",
  required: ["id", "timestamp", "action", "details", "ip"],
  properties: {
    id: { bsonType: "string" },
    timestamp: { bsonType: "date" },
    action: { enum: logActions },
    details: { bsonType: "string" },
    userId: { bsonType: ["string", "null"] },
    ip: { bsonType: "string" }
  }
};

const aiSessionSchema = {
  bsonType: "object",
  required: ["messages", "createdAt", "updatedAt"],
  properties: {
    id: { bsonType: "string" },
    userId: { bsonType: ["string", "null"] },
    sessionId: { bsonType: ["string", "null"] },
    messages: {
      bsonType: "array",
      items: {
        bsonType: "object",
        required: ["role", "text", "timestamp"],
        properties: {
          role: { enum: chatRoles },
          text: { bsonType: "string" },
          isError: { bsonType: "bool" },
          timestamp: { bsonType: "date" }
        }
      }
    },
    createdAt: { bsonType: "date" },
    updatedAt: { bsonType: "date" }
  }
};


ensureCollection("products", productSchema);
ensureCollection("users", userSchema);
ensureCollection("auth_sessions", authSessionSchema);
ensureCollection("login_attempts", loginAttemptSchema);
ensureCollection("carts", cartSchema);
ensureCollection("orders", orderSchema);
ensureCollection("activity_logs", activityLogSchema);
ensureCollection("ai_sessions", aiSessionSchema);

// Indexes

database.products.createIndex({ id: 1 }, { unique: true });
database.products.createIndex({ category: 1, isNew: 1 });

database.users.createIndex({ id: 1 }, { unique: true });
database.users.createIndex({ email: 1 }, { unique: true });
database.users.createIndex({ role: 1 });

database.auth_sessions.createIndex({ userId: 1 });
database.auth_sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });

database.login_attempts.createIndex({ email: 1 }, { unique: true });
database.login_attempts.createIndex({ updatedAt: 1 }, { expireAfterSeconds: 86400 });

database.carts.createIndex({ userId: 1 }, { unique: true, sparse: true });
database.carts.createIndex({ sessionId: 1 }, { unique: true, sparse: true });
database.carts.createIndex({ updatedAt: 1 });

database.orders.createIndex({ userId: 1, createdAt: -1 });
database.orders.createIndex({ status: 1, createdAt: -1 });

database.activity_logs.createIndex({ userId: 1, timestamp: -1 });
database.activity_logs.createIndex({ action: 1, timestamp: -1 });

database.ai_sessions.createIndex({ userId: 1, updatedAt: -1 });
database.ai_sessions.createIndex({ sessionId: 1, updatedAt: -1 });


print("MongoDB initialized for database:", dbName);
