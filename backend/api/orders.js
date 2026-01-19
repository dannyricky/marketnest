import clientPromise from "../utils/db.js";
import jwt from "jsonwebtoken";

export default async function handler(req, res) {
  const client = await clientPromise;
  const db = client.db("marketnest");

  // POST: place order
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

    const { products, totalAmount } = req.body;
    if (!products || !totalAmount)
      return res.status(400).json({ error: "Missing order details" });

    const result = await db.collection("orders").insertOne({
      userId: decoded.userId,
      products,
      totalAmount,
      status: "pending",
      createdAt: new Date(),
    });

    return res.status(201).json({ message: "Order placed", orderId: result.insertedId });
  }

  // GET: fetch user orders
  if (req.method === "GET") {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: "Unauthorized" });

    const token = authHeader.split(" ")[1];
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ error: "Invalid token" });
    }

    const orders = await db
      .collection("orders")
      .find({ userId: decoded.userId })
      .toArray();

    return res.status(200).json(orders);
  }

  res.status(405).json({ error: "Method not allowed" });
}
