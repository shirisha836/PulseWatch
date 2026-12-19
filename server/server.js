
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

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

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
