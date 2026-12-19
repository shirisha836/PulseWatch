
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
      default: 30
    },
    timeoutThreshold: {
      type: Number,
      default: 60
    },
    heartbeatToken: {
      type: String,
      default: () => crypto.randomBytes(16).toString("hex"),
      unique: true
    },
    lastSeenAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ["healthy", "down"],
      default: "healthy"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Service", serviceSchema);
