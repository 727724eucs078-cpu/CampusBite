const mongoose = require("mongoose");
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  studentId: { type: String, trim: true, default: "" },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ["student", "admin"], default: "student" }
}, { timestamps: true });
module.exports = mongoose.model("User", userSchema);
