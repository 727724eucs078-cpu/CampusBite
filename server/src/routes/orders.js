const router = require("express").Router();
const mongoose = require("mongoose");
const Food = require("../models/Food");
const Order = require("../models/Order");
const { protect, adminOnly } = require("../middleware/auth");

router.post("/", protect, async (req, res) => {
  const { items, note } = req.body;
  if (!Array.isArray(items) || !items.length) return res.status(400).json({ message: "Cart is empty" });
  const ids = items.map(x => x.foodId);
  if (ids.some(id => !mongoose.isValidObjectId(id))) return res.status(400).json({ message: "Invalid food item" });
  const foods = await Food.find({ _id: { $in: ids }, available: true });
  if (foods.length !== ids.length) return res.status(400).json({ message: "One or more food items are unavailable" });
  const orderItems = items.map((entry) => {
    const food = foods.find(f => String(f._id) === String(entry.foodId));
    const qty = Number(entry.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) throw Object.assign(new Error("Quantity must be between 1 and 20"), { status: 400 });
    return { food: food._id, name: food.name, price: food.price, qty };
  });
  const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const order = await Order.create({
    user: req.user._id, items: orderItems, subtotal, serviceFee: 5,
    total: subtotal + 5, note: String(note || "").slice(0, 300)
  });
  res.status(201).json(order);
});

router.get("/my", protect, async (req, res) => {
  res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }));
});

router.get("/", protect, adminOnly, async (req, res) => {
  res.json(await Order.find().populate("user", "name email studentId").sort({ createdAt: -1 }));
});

router.patch("/:id/status", protect, adminOnly, async (req, res) => {
  const allowed = ["Preparing", "Ready", "Collected", "Cancelled"];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ message: "Invalid order status" });
  const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  if (!order) return res.status(404).json({ message: "Order not found" });
  res.json(order);
});
module.exports = router;
