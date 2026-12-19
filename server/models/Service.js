
const mongoose = require("mongoose");
const crypto = require("crypto");

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    heartbeatInterval: {
      type: Number,
      min: 1,
      default: 30
    },
    timeoutThreshold: {
      type: Number,
      min: 1,
      default: 60
    },
    heartbeatToken: {
      type: String,
      default: () => crypto.randomBytes(16).toString("hex"),
      unique: true
    },
    lastSeenAt: {
      type: Date,
      default: null
    },
    status: {
      type: String,
      enum: ["pending", "healthy", "down"],
      default: "pending"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Service", serviceSchema);
