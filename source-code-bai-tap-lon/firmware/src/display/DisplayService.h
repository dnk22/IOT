#pragma once
#include <Arduino.h>
#include <Adafruit_SSD1306.h>
#include <cstdint>
#include "display/VietnameseOledRenderer.h"
#include "models/Models.h"

class DisplayService {
 public:
  DisplayService();
  bool begin();
  void tick(const SensorReading& reading);
  bool isAvailable() const;
 private:
  void renderDashboard(const SensorReading& reading);
  Adafruit_SSD1306 display_;
  VietnameseOledRenderer textRenderer_;
  bool initializationAttempted_ = false;
  bool available_ = false;
  bool hasRendered_ = false;
  std::uint32_t lastSampledAtMs_ = 0;
};
