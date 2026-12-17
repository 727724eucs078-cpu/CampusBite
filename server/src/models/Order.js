const mongoose = require("mongoose");
const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  items: [{
    food: { type: mongoose.Schema.Types.ObjectId, ref: "Food", required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    qty: { type: Number, required: true, min: 1 }
  }],
  subtotal: { type: Number, required: true },
  serviceFee: { type: Number, default: 5 },
  total: { type: Number, required: true },
  note: { type: String, default: "", maxlength: 300 },
  status: { type: String, enum: ["Confirmed", "Preparing", "Ready", "Collected", "Cancelled"], default: "Confirmed" },
  paymentMethod: { type: String, enum: ["Pay at counter"], default: "Pay at counter" }
}, { timestamps: true });
module.exports = mongoose.model("Order", orderSchema);
