#include "display/DisplayService.h"

#include <Arduino.h>
#include <Wire.h>
#include <cmath>
#include <cstdio>

#include "AppConfig.h"
#include "Pins.h"

namespace {

constexpr std::int16_t STATUS_Y = 0;
constexpr std::int16_t DIVIDER_Y = 10;
constexpr std::int16_t TEMPERATURE_Y = 15;
constexpr std::int16_t HUMIDITY_Y = 31;
constexpr std::int16_t LIGHT_Y = 47;
constexpr std::int16_t FAN_VALUE_X = 30;
constexpr std::int16_t BUZZER_LABEL_X = 64;
constexpr std::int16_t BUZZER_VALUE_X = 94;

bool isDhtReadingValid(const SensorReading& reading) {
  return reading.dhtValid && std::isfinite(reading.temperatureC) &&
         std::isfinite(reading.humidityPct);
}

bool isLightReadingValid(const SensorReading& reading) {
  return reading.sampledAtMs != 0 &&
         reading.lightRaw <= AppConfig::LDR_ADC_MAX;
}

}  // namespace

DisplayService::DisplayService()
    : display_(AppConfig::OLED_WIDTH, AppConfig::OLED_HEIGHT, &Wire, -1),
      textRenderer_(display_) {
}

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
  Serial.println(F("[Display] Vietnamese dashboard initialized."));
  return true;
}

void DisplayService::tick(const SensorReading& reading, bool fanOn,
                          bool buzzerOn) {
  if (!available_) return;

  const bool contentChanged = !hasRendered_ || fanOn != lastFanOn_ ||
      buzzerOn != lastBuzzerOn_ ||
      reading.sampledAtMs != lastSampledAtMs_;
  if (!contentChanged) return;

  renderDashboard(reading, fanOn, buzzerOn);
  hasRendered_ = true;
  lastFanOn_ = fanOn;
  lastBuzzerOn_ = buzzerOn;
  lastSampledAtMs_ = reading.sampledAtMs;
}

bool DisplayService::isAvailable() const {
  return available_;
}

void DisplayService::renderDashboard(const SensorReading& reading, bool fanOn,
                                     bool buzzerOn) {
  char value[16];
  display_.clearDisplay();

  textRenderer_.drawText(0, STATUS_Y, "Quạt:");
  textRenderer_.drawText(FAN_VALUE_X, STATUS_Y, fanOn ? "BẬT" : "TẮT");
  textRenderer_.drawText(BUZZER_LABEL_X, STATUS_Y, "Còi:");
  textRenderer_.drawText(BUZZER_VALUE_X, STATUS_Y,
                         buzzerOn ? "BẬT" : "TẮT");

  display_.drawLine(0, DIVIDER_Y, AppConfig::OLED_WIDTH - 1, DIVIDER_Y,
                    SSD1306_WHITE);

  textRenderer_.drawText(0, TEMPERATURE_Y, "Nhiệt độ:");
  textRenderer_.drawText(0, HUMIDITY_Y, "Độ ẩm:");
  textRenderer_.drawText(0, LIGHT_Y, "Ánh sáng:");

  if (isDhtReadingValid(reading)) {
    std::snprintf(value, sizeof(value), "%.1f°C", reading.temperatureC);
    textRenderer_.drawRightAligned(AppConfig::OLED_WIDTH - 1, TEMPERATURE_Y,
                                   value);
    std::snprintf(value, sizeof(value), "%.1f%%", reading.humidityPct);
    textRenderer_.drawRightAligned(AppConfig::OLED_WIDTH - 1, HUMIDITY_Y,
                                   value);
  } else {
    textRenderer_.drawRightAligned(AppConfig::OLED_WIDTH - 1, TEMPERATURE_Y,
                                   "--");
    textRenderer_.drawRightAligned(AppConfig::OLED_WIDTH - 1, HUMIDITY_Y,
                                   "--");
  }

  if (isLightReadingValid(reading)) {
    std::snprintf(value, sizeof(value), "%u",
                  static_cast<unsigned int>(reading.lightRaw));
    textRenderer_.drawRightAligned(AppConfig::OLED_WIDTH - 1, LIGHT_Y, value);
  } else {
    textRenderer_.drawRightAligned(AppConfig::OLED_WIDTH - 1, LIGHT_Y, "--");
  }

  display_.display();
}
