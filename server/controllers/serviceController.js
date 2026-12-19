
const Service = require("../models/Service");

exports.createService = async (req, res) => {
  try {
    const { name, heartbeatInterval, timeoutThreshold } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Service name is required" });
    }

    const interval = Number(heartbeatInterval || 30);
    const threshold = Number(timeoutThreshold || 60);

    if (!Number.isFinite(interval) || !Number.isFinite(threshold) ||
        interval < 1 || threshold <= interval) {
      return res.status(400).json({
        message: "Timeout must be greater than the heartbeat interval"
      });
    }

    const service = await Service.create({
      name: name.trim(),
      heartbeatInterval: interval,
      timeoutThreshold: threshold
    });

    res.status(201).json(service);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getServices = async (req, res) => {
  try {
    const services = await Service.find().sort({ createdAt: -1 });
    res.json(services);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
