import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { products } from "./data.js";

const app = express();
const port = process.env.PORT || 3001;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(__dirname, "../dist");
const orders = [];
const pool = process.env.DATABASE_URL ? new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false }) : null;

app.use(cors());
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (_req, res) => res.json({ status: "ok", database: pool ? "postgres" : "memory" }));
app.get("/api/products", (req, res) => {
  const { category, search } = req.query;
  let result = products;
  if (category && category !== "All") result = result.filter((item) => item.category === category);
  if (search) result = result.filter((item) => `${item.name} ${item.description}`.toLowerCase().includes(String(search).toLowerCase()));
  res.json(result);
});
app.get("/api/products/:id", (req, res) => {
  const product = products.find((item) => item.id === req.params.id);
  return product ? res.json(product) : res.status(404).json({ error: "Product not found" });
});
app.post("/api/payments/fake", (req, res) => {
  const { cardNumber, expiry, cvv, amount } = req.body;
  const digits = String(cardNumber || "").replace(/\D/g, "");
  if (digits.length < 12 || !expiry || !/^\d{3,4}$/.test(String(cvv || "")) || Number(amount) <= 0) {
    return res.status(400).json({ error: "Enter a valid card number, expiry, and CVV" });
  }
  if (digits.startsWith("4000")) {
    return res.status(402).json({ error: "Card declined by the fake gateway. Try 4242 4242 4242 4242." });
  }
  res.json({
    status: "succeeded",
    transactionId: `FAKE-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
    amount: Number(amount),
    last4: digits.slice(-4)
  });
});
app.post("/api/orders", async (req, res) => {
  const { customer, items, payment } = req.body;
  if (!customer?.email || !Array.isArray(items) || items.length === 0 || !payment?.transactionId) return res.status(400).json({ error: "Customer email, items, and a successful payment are required" });
  const cleanItems = items.map(({ id, quantity }) => ({ id, quantity: Math.max(1, Number(quantity) || 1) }));
  const total = cleanItems.reduce((sum, item) => sum + (products.find((p) => p.id === item.id)?.price || 0) * item.quantity, 0);
  const order = { id: `NS-${Date.now().toString(36).toUpperCase()}`, customer, items: cleanItems, payment, total, createdAt: new Date().toISOString() };
  if (pool) {
    await pool.query("CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, customer JSONB NOT NULL, items JSONB NOT NULL, payment JSONB NOT NULL, total NUMERIC NOT NULL, created_at TIMESTAMPTZ DEFAULT NOW())");
    await pool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment JSONB");
    await pool.query("INSERT INTO orders (id, customer, items, payment, total) VALUES ($1,$2,$3,$4,$5)", [order.id, customer, cleanItems, payment, total]);
  } else {
    orders.push(order);
  }
  res.status(201).json(order);
});

app.use(express.static(dist));
app.get("/{*splat}", (_req, res) => res.sendFile(path.join(dist, "index.html")));
app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "An unexpected server error occurred" });
});

app.listen(port, () => console.log(`Northstar Market listening on http://localhost:${port}`));
