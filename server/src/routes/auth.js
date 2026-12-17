const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { protect } = require("../middleware/auth");

function makeToken(user) {
  return jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
}
function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email, studentId: user.studentId, role: user.role };
}

router.post("/register", async (req, res) => {
  const { name, email, password, studentId } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: "Name, email and password are required" });
  if (String(password).length < 8) return res.status(400).json({ message: "Password must contain at least 8 characters" });
  const existing = await User.findOne({ email: String(email).toLowerCase() });
  if (existing) return res.status(409).json({ message: "An account with this email already exists" });
  const hash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, password: hash, studentId });
  res.status(201).json({ token: makeToken(user), user: publicUser(user) });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email || "").toLowerCase() }).select("+password");
  if (!user || !(await bcrypt.compare(password || "", user.password))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }
  res.json({ token: makeToken(user), user: publicUser(user) });
});

router.get("/me", protect, (req, res) => res.json({ user: publicUser(req.user) }));
module.exports = router;
