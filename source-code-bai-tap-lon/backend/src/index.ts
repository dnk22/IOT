import { createServer } from "node:http";
import cors, { type CorsOptions } from "cors";
import express from "express";

import { createApiRouter } from "./api/routes/index.js";
import { loadConfig } from "./config/env.js";
import { openDatabase } from "./database/database.js";
import { initializeSchema } from "./database/schema.js";
import { createAvailabilityHandler } from "./mqtt/handlers/availabilityHandler.js";
import { createStatusHandler } from "./mqtt/handlers/statusHandler.js";
import { createTelemetryHandler } from "./mqtt/handlers/telemetryHandler.js";
import { createMqttClient } from "./mqtt/mqttClient.js";
import { TelemetryProcessor } from "./processing/telemetryProcessor.js";
import { StatusRepository } from "./repositories/statusRepository.js";
import { TelemetryRepository } from "./repositories/telemetryRepository.js";
import { DevicePresenceService } from "./services/devicePresenceService.js";
import { StatusService } from "./services/statusService.js";
import { TelemetryService } from "./services/telemetryService.js";
import { logger } from "./utils/logger.js";
import { WebSocketHub } from "./websocket/webSocketHub.js";

const corsOptions: CorsOptions = {
  origin: true,
  methods: ["GET", "OPTIONS"],
  allowedHeaders: ["Accept", "Content-Type"],
  optionsSuccessStatus: 204,
};

function startApplication(): void {
  const config = loadConfig();
  const database = openDatabase(config.databasePath);
  initializeSchema(database);
  const telemetryRepository = new TelemetryRepository(database, config.maxTelemetryRows);
  const statusRepository = new StatusRepository(database);
  const app = express();
  app.use(cors(corsOptions));
  const httpServer = createServer(app);
  const webSocketHub = new WebSocketHub(httpServer);
  const presenceService = new DevicePresenceService(
    config.deviceId, config.deviceOfflineTimeoutMs, statusRepository, webSocketHub,
  );
  const telemetryService = new TelemetryService(
    config.deviceId, telemetryRepository, new TelemetryProcessor(), webSocketHub,
  );
  const statusService = new StatusService(config.deviceId, statusRepository, presenceService);
  telemetryService.restoreEmaState();
  const mqttClient = createMqttClient(config, {
    availability: createAvailabilityHandler(config.deviceId, presenceService),
    telemetry: createTelemetryHandler(config.deviceId, telemetryService),
    status: createStatusHandler(config.deviceId, statusService),
  }, presenceService);
  app.use("/api", createApiRouter(telemetryRepository, presenceService, config.deviceId));
  presenceService.start();
  httpServer.listen(config.port, () => logger.info("[HTTP] Listening on port " + config.port));
  let shuttingDown = false;
  const shutdown = (): void => {
    if (shuttingDown) return;
    shuttingDown = true;
    presenceService.dispose();
    mqttClient.end(true);
    webSocketHub.close();
    httpServer.close(() => database.close());
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}
try { startApplication(); }
catch (error) { logger.error("[App] Startup failed", error); process.exitCode = 1; }
