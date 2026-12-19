const assert = require("node:assert/strict");
const { test } = require("node:test");
const Incident = require("../models/Incident");
const Service = require("../models/Service");
const startMonitoring = require("../services/monitoringService");
const { receiveHeartbeat } = require("../controllers/heartbeatController");

const createModels = (services, incidents = []) => {
  const serviceMatches = (service, filter) => {
    if (filter._id && service._id !== filter._id) return false;
    if (filter.status && service.status !== filter.status) return false;
    if (
      filter.timeoutThreshold !== undefined &&
      service.timeoutThreshold !== filter.timeoutThreshold
    ) {
      return false;
    }
    if (filter.lastSeenAt !== undefined) {
      if (filter.lastSeenAt === null && service.lastSeenAt !== null) return false;
      if (
        filter.lastSeenAt instanceof Date &&
        new Date(service.lastSeenAt).getTime() !== filter.lastSeenAt.getTime()
      ) {
        return false;
      }
    }
    if (
      filter.createdAt?.$lte &&
      new Date(service.createdAt).getTime() > filter.createdAt.$lte.getTime()
    ) {
      return false;
    }
    return true;
  };

  const ServiceModel = {
    find: async () => services,
    findById: async (id) => services.find((service) => service._id === id) || null,
    findOneAndUpdate: async (filter, update) => {
      const service = services.find((candidate) =>
        serviceMatches(candidate, filter)
      );
      if (!service) return null;
      Object.assign(service, update.$set);
      return service;
    }
  };

  const IncidentModel = {
    findOneAndUpdate: async (filter, update) => {
      let incident = incidents.find(
        (candidate) =>
          candidate.service === filter.service && candidate.status === "open"
      );
      if (!incident) {
        incident = {
          service: filter.service,
          status: "open",
          ...update.$setOnInsert
        };
        incidents.push(incident);
      }
      return incident;
    },
    updateMany: async (filter, update) => {
      for (const incident of incidents) {
        if (
          incident.service === filter.service &&
          incident.status === filter.status
        ) {
          Object.assign(incident, update.$set);
        }
      }
    }
  };

  return { ServiceModel, IncidentModel, incidents };
};

const quietLogger = { log() {}, error() {} };

test("new services start pending with no heartbeat timestamp", () => {
  const service = new Service({ name: "New service" });

  assert.equal(service.status, "pending");
  assert.equal(service.lastSeenAt, null);
});

test("pending services stay pending until their timeout, then go down once", async () => {
  const createdAt = new Date("2026-01-01T00:00:00.000Z");
  let currentTime = createdAt.getTime() + 29_000;
  const services = [{
    _id: "pending-service",
    name: "Pending service",
    status: "pending",
    lastSeenAt: null,
    createdAt,
    timeoutThreshold: 30
  }];
  const models = createModels(services);
  const monitor = startMonitoring.createMonitoringService({
    ...models,
    now: () => currentTime,
    logger: quietLogger
  });

  await monitor.checkServices();
  assert.equal(services[0].status, "pending");
  assert.equal(models.incidents.length, 0);

  currentTime = createdAt.getTime() + 30_000;
  await monitor.checkServices();
  assert.equal(services[0].status, "down");
  assert.equal(models.incidents.length, 1);
  assert.equal(models.incidents[0].status, "open");

  await monitor.checkServices();
  assert.equal(models.incidents.length, 1);
});

test("healthy services go down when the last heartbeat exceeds the timeout", async () => {
  const lastSeenAt = new Date("2026-01-01T00:00:00.000Z");
  const services = [{
    _id: "healthy-service",
    name: "Healthy service",
    status: "healthy",
    lastSeenAt,
    createdAt: lastSeenAt,
    timeoutThreshold: 60
  }];
  const models = createModels(services);
  const monitor = startMonitoring.createMonitoringService({
    ...models,
    now: () => lastSeenAt.getTime() + 60_000,
    logger: quietLogger
  });

  await monitor.checkServices();

  assert.equal(services[0].status, "down");
  assert.equal(models.incidents.length, 1);
});

test("monitoring resolves lingering incidents for a healthy service", async () => {
  const lastSeenAt = new Date("2026-01-01T00:00:00.000Z");
  const services = [{
    _id: "recovered-service",
    name: "Recovered service",
    status: "healthy",
    lastSeenAt,
    createdAt: lastSeenAt,
    timeoutThreshold: 60
  }];
  const models = createModels(services, [{
    service: services[0]._id,
    status: "open",
    resolvedAt: null
  }]);
  const monitor = startMonitoring.createMonitoringService({
    ...models,
    now: () => lastSeenAt.getTime() + 1_000,
    logger: quietLogger
  });

  await monitor.checkServices();

  assert.equal(models.incidents[0].status, "resolved");
  assert.ok(models.incidents[0].resolvedAt instanceof Date);
});

test("a heartbeat marks a service healthy and resolves its open incident", async () => {
  const service = {
    _id: "recovering-service",
    heartbeatToken: "test-token",
    status: "down",
    lastSeenAt: null,
    save: async () => {}
  };
  const incidents = [{
    service: service._id,
    status: "open",
    resolvedAt: null
  }];
  const originalFindOne = Service.findOne;
  const originalUpdateMany = Incident.updateMany;

  Service.findOne = async () => service;
  Incident.updateMany = async (filter, update) => {
    for (const incident of incidents) {
      if (
        incident.service === filter.service &&
        incident.status === filter.status
      ) {
        Object.assign(incident, update.$set);
      }
    }
  };

  try {
    let responseBody;
    const response = {
      json(body) {
        responseBody = body;
        return this;
      },
      status(code) {
        assert.fail(`Unexpected response status ${code}`);
      }
    };

    await receiveHeartbeat({ params: { token: "test-token" } }, response);

    assert.equal(service.status, "healthy");
    assert.ok(service.lastSeenAt instanceof Date);
    assert.equal(incidents[0].status, "resolved");
    assert.equal(
      incidents[0].resolvedAt.getTime(),
      service.lastSeenAt.getTime()
    );
    assert.equal(responseBody.status, "healthy");
  } finally {
    Service.findOne = originalFindOne;
    Incident.updateMany = originalUpdateMany;
  }
});

test("incident schema has a unique partial index for open incidents", () => {
  const openIncidentIndex = Incident.schema.indexes().find(
    ([fields, options]) =>
      fields.service === 1 &&
      options.unique === true &&
      options.partialFilterExpression?.status === "open"
  );

  assert.ok(openIncidentIndex);
});

test("overlapping scans are skipped and database errors are logged", async () => {
  let releaseFind;
  let findCalls = 0;
  const loggedErrors = [];
  const blockingServiceModel = {
    find: async () => {
      findCalls += 1;
      await new Promise((resolve) => {
        releaseFind = resolve;
      });
      return [];
    }
  };
  const monitor = startMonitoring.createMonitoringService({
    ServiceModel: blockingServiceModel,
    IncidentModel: {},
    logger: {
      log() {},
      error(...args) {
        loggedErrors.push(args);
      }
    }
  });

  const firstScan = monitor.checkServices();
  await Promise.resolve();
  await monitor.checkServices();
  assert.equal(findCalls, 1);
  releaseFind();
  await firstScan;

  const failingMonitor = startMonitoring.createMonitoringService({
    ServiceModel: {
      find: async () => {
        throw new Error("database unavailable");
      }
    },
    IncidentModel: {},
    logger: {
      log() {},
      error(...args) {
        loggedErrors.push(args);
      }
    }
  });

  await failingMonitor.checkServices();
  assert.equal(loggedErrors.length, 1);
  assert.match(String(loggedErrors[0][1]), /database unavailable/);
});
