const mongoose = require("mongoose");
const foodSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  category: { type: String, enum: ["Breakfast", "Lunch", "Snacks", "Drinks"], required: true },
  price: { type: Number, required: true, min: 1 },
  emoji: { type: String, default: "🍽️" },
  available: { type: Boolean, default: true },
  popular: { type: Boolean, default: false }
}, { timestamps: true });
module.exports = mongoose.model("Food", foodSchema);
