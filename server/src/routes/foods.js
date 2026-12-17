const router = require("express").Router();
const Food = require("../models/Food");
const { protect, adminOnly } = require("../middleware/auth");

router.get("/", async (req, res) => {
  const filter = { available: true };
  if (req.query.category && req.query.category !== "All") filter.category = req.query.category;
  if (req.query.search) filter.name = { $regex: String(req.query.search), $options: "i" };
  res.json(await Food.find(filter).sort({ popular: -1, name: 1 }));
});

router.post("/", protect, adminOnly, async (req, res) => {
  const food = await Food.create(req.body);
  res.status(201).json(food);
});
router.put("/:id", protect, adminOnly, async (req, res) => {
  const food = await Food.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!food) return res.status(404).json({ message: "Food item not found" });
  res.json(food);
});
router.delete("/:id", protect, adminOnly, async (req, res) => {
  const food = await Food.findByIdAndDelete(req.params.id);
  if (!food) return res.status(404).json({ message: "Food item not found" });
  res.json({ message: "Food item deleted" });
});
module.exports = router;
