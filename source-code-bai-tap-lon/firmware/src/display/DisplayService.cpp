#include "display/DisplayService.h"
#include <Arduino.h>
#include <Wire.h>
#include <cmath>
#include <cstdio>
#include "AppConfig.h"
#include "Pins.h"

namespace {
constexpr std::int16_t TEMPERATURE_Y = 9;
constexpr std::int16_t HUMIDITY_Y = 27;
constexpr std::int16_t LIGHT_Y = 45;

bool dhtValid(const SensorReading& reading) {
  return reading.dhtValid && std::isfinite(reading.temperatureC) &&
         std::isfinite(reading.humidityPct);
}
bool lightValid(const SensorReading& reading) {
  return reading.sampledAtMs != 0 && reading.lightRaw <= AppConfig::LDR_ADC_MAX;
}
}  // namespace

DisplayService::DisplayService()
    : display_(AppConfig::OLED_WIDTH, AppConfig::OLED_HEIGHT, &Wire, -1),
      textRenderer_(display_) {}

bool DisplayService::begin() {
  if (initializationAttempted_) return available_;
  initializationAttempted_ = true;
  Wire.begin(Pins::OLED_SDA, Pins::OLED_SCL);
  if (!display_.begin(SSD1306_SWITCHCAPVCC, AppConfig::OLED_I2C_ADDRESS)) {
    Serial.println(F("[Display] OLED initialization failed."));
    return false;
  }
  display_.clearDisplay();
  display_.setTextColor(SSD1306_WHITE);
  display_.setTextSize(1);
  display_.setTextWrap(false);
  display_.display();
  available_ = true;
  Serial.println(F("[Display] BTL Vietnamese sensor dashboard ready."));
  return true;
}

void DisplayService::tick(const SensorReading& reading) {
  if (!available_) return;
  if (hasRendered_ && reading.sampledAtMs == lastSampledAtMs_) return;
  renderDashboard(reading);
  hasRendered_ = true;
  lastSampledAtMs_ = reading.sampledAtMs;
}

bool DisplayService::isAvailable() const { return available_; }

void DisplayService::renderDashboard(const SensorReading& reading) {
  char value[16];
  display_.clearDisplay();
  textRenderer_.drawText(0, TEMPERATURE_Y, "Nhiệt độ:");
  textRenderer_.drawText(0, HUMIDITY_Y, "Độ ẩm:");
  textRenderer_.drawText(0, LIGHT_Y, "Ánh sáng:");
  if (dhtValid(reading)) {
    std::snprintf(value, sizeof(value), "%.1f°C", reading.temperatureC);
    textRenderer_.drawRightAligned(AppConfig::OLED_WIDTH - 1, TEMPERATURE_Y, value);
    std::snprintf(value, sizeof(value), "%.1f%%", reading.humidityPct);
    textRenderer_.drawRightAligned(AppConfig::OLED_WIDTH - 1, HUMIDITY_Y, value);
  } else {
    textRenderer_.drawRightAligned(AppConfig::OLED_WIDTH - 1, TEMPERATURE_Y, "--");
    textRenderer_.drawRightAligned(AppConfig::OLED_WIDTH - 1, HUMIDITY_Y, "--");
  }
  if (lightValid(reading)) {
    std::snprintf(value, sizeof(value), "%u",
                  static_cast<unsigned int>(reading.lightRaw));
    textRenderer_.drawRightAligned(AppConfig::OLED_WIDTH - 1, LIGHT_Y, value);
  } else {
    textRenderer_.drawRightAligned(AppConfig::OLED_WIDTH - 1, LIGHT_Y, "--");
  }
  display_.display();
}
