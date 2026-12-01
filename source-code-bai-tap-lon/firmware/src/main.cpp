#include <Arduino.h>

#include "AppConfig.h"
#include "actuators/ActuatorService.h"
#include "automation/AutomationService.h"
#include "display/DisplayService.h"
#include "models/Models.h"
#include "mqtt/MqttService.h"
#include "network/WifiService.h"
#include "sensors/SensorService.h"

namespace {

SensorService sensorService;
WifiService wifiService;
ActuatorService actuatorService;
AutomationService automationService(actuatorService);
MqttService mqttService(actuatorService, automationService, wifiService);
DisplayService displayService;
SensorReading latestReading;

std::uint32_t lastSampleAtMs = 0;
std::uint32_t lastStatusPublishAtMs = 0;

void printReading(const SensorReading& reading) {
  Serial.println(F("[Sensor]"));
  Serial.print(F("Sampled at  : "));
  Serial.print(reading.sampledAtMs);
  Serial.println(F(" ms"));

  if (reading.dhtValid) {
    Serial.print(F("Temperature : "));
    Serial.print(reading.temperatureC, 2);
    Serial.println(F(" C"));
    Serial.print(F("Humidity    : "));
    Serial.print(reading.humidityPct, 2);
    Serial.println(F(" %"));
  } else {
    Serial.println(F("Temperature : INVALID"));
    Serial.println(F("Humidity    : INVALID"));
  }

  Serial.print(F("Light raw   : "));
  Serial.println(reading.lightRaw);
  Serial.print(F("Light pct   : "));
  Serial.print(reading.lightPct, 2);
  Serial.println(F(" %"));
  Serial.print(F("DHT status  : "));
  Serial.println(reading.dhtValid ? F("OK") : F("ERROR"));
  Serial.println();
}

}  // namespace

void setup() {
  Serial.begin(AppConfig::SERIAL_BAUD_RATE);
  if (AppConfig::ENABLE_ACTUATORS) {
    actuatorService.begin();
  }
  automationService.begin();
  sensorService.begin();
  if (AppConfig::ENABLE_OLED) {
    displayService.begin();
  }
  wifiService.begin();
  mqttService.begin();

  Serial.println();
  Serial.println(F("IoT Smart Room - BTL Phase 2"));
  Serial.println(F("Local sensor sampling and MQTT telemetry started"));
}

void loop() {
  wifiService.loop();
  const bool wifiConnected = wifiService.isConnected();
  mqttService.loop(wifiConnected);
  const bool mqttConnected = mqttService.isConnected();

  const std::uint32_t nowMs = millis();

  if (nowMs - lastSampleAtMs >= AppConfig::SENSOR_SAMPLE_INTERVAL_MS) {
    lastSampleAtMs = nowMs;
    latestReading = sensorService.read();
    printReading(latestReading);
    if (mqttConnected) {
      mqttService.publishTelemetry(latestReading);
    }
    if (automationService.evaluate(latestReading, nowMs) &&
        mqttConnected) {
      mqttService.publishStatus();
      lastStatusPublishAtMs = nowMs;
    }
  }

  if (AppConfig::ENABLE_OLED) {
    displayService.tick(latestReading, actuatorService.isFanOn(),
                        actuatorService.isBuzzerOn());
  }

  if (mqttConnected &&
      nowMs - lastStatusPublishAtMs >=
      AppConfig::MQTT_STATUS_PUBLISH_INTERVAL_MS) {
    lastStatusPublishAtMs = nowMs;
    mqttService.publishStatus();
  }
}
