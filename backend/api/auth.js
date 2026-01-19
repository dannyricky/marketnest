import clientPromise from "../../utils/db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export default async function handler(req, res) {
  const client = await clientPromise;
  const db = client.db("marketnest");

  if (req.method === "POST") {
    const { action } = req.query;

    // Signup
    if (action === "signup") {
      const { name, email, password } = req.body;
      if (!name || !email || !password)
        return res.status(400).json({ error: "All fields required" });

      const existing = await db.collection("users").findOne({ email });
      if (existing) return res.status(400).json({ error: "Email already exists" });

      const hashed = await bcrypt.hash(password, 10);
      const result = await db.collection("users").insertOne({
        name,
        email,
        password: hashed,
        role: "customer",
        createdAt: new Date(),
      });

      return res.status(201).json({ message: "User created", userId: result.insertedId });
    }

    // Login
    if (action === "login") {
      const { email, password } = req.body;
      const user = await db.collection("users").findOne({ email });
      if (!user) return res.status(400).json({ error: "Invalid credentials" });

      const valid = await bcrypt.compare(password, user.password);
      if (!valid) return res.status(400).json({ error: "Invalid credentials" });

      const token = jwt.sign(
        { userId: user._id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
      );

      return res.status(200).json({
        token,
        user: { name: user.name, email: user.email, role: user.role },
      });
    }

    return res.status(400).json({ error: "Invalid action" });
  }

  res.status(405).json({ error: "Method not allowed" });
}
