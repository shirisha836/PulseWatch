
const mongoose = require("mongoose");

const incidentSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true
    },
    message: {
      type: String,
      default: "Heartbeat missed. Service is down."
    },
    status: {
      type: String,
      enum: ["open", "resolved"],
      default: "open"
    },
    startedAt: {
      type: Date,
      default: Date.now
    },
    resolvedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

incidentSchema.index(
  { service: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "open" }
  }
);

module.exports = mongoose.model("Incident", incidentSchema);
