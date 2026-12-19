
const express = require("express");
const router = express.Router();

const { receiveHeartbeat } = require("../controllers/heartbeatController");

router.post("/:token", receiveHeartbeat);

module.exports = router;
