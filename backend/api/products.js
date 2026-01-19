import clientPromise from "../../utils/db.js";
import jwt from "jsonwebtoken";

export default async function handler(req, res) {
  const client = await clientPromise;
  const db = client.db("marketnest");

  // GET: fetch products
  if (req.method === "GET") {
    const products = await db.collection("products").find({}).toArray();
    return res.status(200).json(products);
  }

  // POST: add product (admin only)
  if (req.method === "POST") {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: "Unauthorized" });

    const token = authHeader.split(" ")[1];
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ error: "Invalid token" });
    }

    if (decoded.role !== "admin") return res.status(403).json({ error: "Admin only" });

    const { name, description, price, stock, category, images } = req.body;
    if (!name || !price) return res.status(400).json({ error: "Missing fields" });

    const result = await db.collection("products").insertOne({
      name,
      description,
      price,
      stock,
      category,
      images,
      createdAt: new Date(),
    });

    return res.status(201).json({ message: "Product added", productId: result.insertedId });
  }

  res.status(405).json({ error: "Method not allowed" });
}
