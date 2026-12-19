
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const startMonitoring = require("./services/monitoringService");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "PulseWatch API is running!" });
});

app.use("/api/services", require("./routes/serviceRoutes"));
app.use("/api/heartbeats", require("./routes/heartbeatRoutes"));
app.use("/api/incidents", require("./routes/incidentRoutes"));

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  const monitoringTask = startMonitoring();

  const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });

  const shutdown = () => {
    monitoringTask.stop();
    server.close(async () => {
      try {
        await mongoose.disconnect();
        process.exit(0);
      } catch (error) {
        console.error("Shutdown failed:", error.message);
        process.exit(1);
      }
    });
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
};

startServer();
