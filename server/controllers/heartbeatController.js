
const Service = require("../models/Service");
const Incident = require("../models/Incident");

exports.receiveHeartbeat = async (req, res) => {
  try {
    const service = await Service.findOne({
      heartbeatToken: req.params.token
    });

    if (!service) {
      return res.status(404).json({
        message: "Invalid heartbeat token"
      });
    }

    const heartbeatAt = new Date();
    service.lastSeenAt = heartbeatAt;
    service.status = "healthy";
    await service.save();

    await Incident.updateMany(
      {
        service: service._id,
        status: "open"
      },
      {
        $set: {
          status: "resolved",
          resolvedAt: heartbeatAt
        }
      }
    );

    res.json({
      message: "Heartbeat received successfully",
      status: service.status
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};
