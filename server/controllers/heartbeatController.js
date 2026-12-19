
const Service = require("../models/Service");
const Incident = require("../models/Incident");

exports.receiveHeartbeat = async (req, res) => {
  try {
    const service = await Service.findOne({
      heartbeatToken: req.params.token
    });

    if (!service) {
      return res.status(404).json({ message: "Invalid heartbeat token" });
    }

    service.lastSeenAt = new Date();
    service.status = "healthy";
    await service.save();

    await Incident.findOneAndUpdate(
      { service: service._id, status: "open" },
      { status: "resolved", resolvedAt: new Date() }
    );

    res.json({
      message: "Heartbeat received successfully",
      status: service.status
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
