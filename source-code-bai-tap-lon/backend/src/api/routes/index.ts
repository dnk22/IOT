import { Router } from "express";
import type { DevicePresenceService } from "../../services/devicePresenceService.js";
import type { TelemetryRepository } from "../../repositories/telemetryRepository.js";
import {
  createLatestTelemetryController,
  createRecentTelemetryController,
  createTelemetryHistoryController,
} from "../controllers/telemetryController.js";
import { createStatusController } from "../controllers/statusController.js";

export function createApiRouter(
  telemetryRepository: TelemetryRepository,
  presenceService: DevicePresenceService,
  deviceId: string,
): Router {
  const router = Router();
  router.get("/health", (_request, response) => { response.json({ status: "ok" }); });
  router.get("/telemetry/latest", createLatestTelemetryController(telemetryRepository, deviceId));
  router.get("/telemetry/recent", createRecentTelemetryController(telemetryRepository, deviceId));
  router.get("/telemetry/history", createTelemetryHistoryController(telemetryRepository, deviceId));
  router.get("/status", createStatusController(presenceService));
  return router;
}
