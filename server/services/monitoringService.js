const cron = require("node-cron");
const Service = require("../models/Service");
const Incident = require("../models/Incident");

const createMonitoringService = ({
  ServiceModel = Service,
  IncidentModel = Incident,
  cronModule = cron,
  now = Date.now,
  logger = console
} = {}) => {
  let isChecking = false;
  let scheduledTask = null;

  const resolveOpenIncidents = async (serviceId) => {
    await IncidentModel.updateMany(
      { service: serviceId, status: "open" },
      {
        $set: {
          status: "resolved",
          resolvedAt: new Date(now())
        }
      }
    );
  };

  const ensureOpenIncident = async (service) => {
    try {
      await IncidentModel.findOneAndUpdate(
        { service: service._id, status: "open" },
        {
          $setOnInsert: {
            message: `Service "${service.name}" is down. Heartbeat timeout exceeded.`,
            startedAt: new Date(now())
          }
        },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
      );
    } catch (error) {
      // A concurrent insert can win the partial unique index race.
      if (error.code !== 11000) throw error;
    }

    // A heartbeat can arrive between marking the service down and creating its incident.
    const currentService = await ServiceModel.findById(service._id);
    if (!currentService || currentService.status !== "down") {
      await resolveOpenIncidents(service._id);
    }
  };

  const checkServices = async () => {
    if (isChecking) return;

    isChecking = true;
    try {
      const services = await ServiceModel.find({});

      for (const service of services) {
        try {
          if (service.status === "down") {
            await ensureOpenIncident(service);
            continue;
          }

          if (service.status !== "pending" && service.status !== "healthy") {
            continue;
          }

          const timeoutSeconds = Number(service.timeoutThreshold);
          const lastHeartbeat = service.lastSeenAt || service.createdAt;
          const lastHeartbeatTime = lastHeartbeat
            ? new Date(lastHeartbeat).getTime()
            : Number.NaN;
          const currentTime = now();

          if (
            !Number.isFinite(timeoutSeconds) ||
            timeoutSeconds <= 0 ||
            !Number.isFinite(lastHeartbeatTime)
          ) {
            continue;
          }

          if (currentTime - lastHeartbeatTime < timeoutSeconds * 1000) {
            if (service.status === "healthy") {
              await resolveOpenIncidents(service._id);
            }
            continue;
          }

          const cutoff = new Date(currentTime - timeoutSeconds * 1000);
          const filter = {
            _id: service._id,
            status: service.status,
            timeoutThreshold: service.timeoutThreshold
          };

          if (service.lastSeenAt) {
            filter.lastSeenAt = service.lastSeenAt;
          } else {
            filter.lastSeenAt = null;
            filter.createdAt = { $lte: cutoff };
          }

          const updatedService = await ServiceModel.findOneAndUpdate(
            filter,
            { $set: { status: "down" } },
            { returnDocument: "after" }
          );

          if (updatedService) {
            await ensureOpenIncident(updatedService);
            logger.log(`INCIDENT CREATED: ${updatedService.name} is down`);
          }
        } catch (error) {
          logger.error(`Monitoring error for service ${service._id}:`, error);
        }
      }
    } catch (error) {
      logger.error("Monitoring error:", error);
    } finally {
      isChecking = false;
    }
  };

  const start = () => {
    if (scheduledTask) return scheduledTask;

    scheduledTask = cronModule.schedule("*/5 * * * * *", checkServices);
    logger.log("PulseWatch monitoring started...");
    void checkServices();
    return scheduledTask;
  };

  const stop = () => {
    if (scheduledTask) {
      scheduledTask.stop();
      scheduledTask = null;
    }
  };

  return { checkServices, start, stop };
};

const monitoringService = createMonitoringService();
const startMonitoring = monitoringService.start;

startMonitoring.checkServices = monitoringService.checkServices;
startMonitoring.stop = monitoringService.stop;
startMonitoring.createMonitoringService = createMonitoringService;

module.exports = startMonitoring;
