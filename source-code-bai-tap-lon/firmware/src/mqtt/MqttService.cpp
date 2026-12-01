#include "mqtt/MqttService.h"
#include <ArduinoJson.h>
#include <cmath>
#include <esp_timer.h>
#include "AppConfig.h"
#include "Secrets.h"
#include "mqtt/MqttTopics.h"
#include "network/WifiService.h"

namespace {
constexpr std::size_t JSON_BUFFER_SIZE = 2048;
std::uint64_t uptimeMilliseconds() {
  return static_cast<std::uint64_t>(esp_timer_get_time()) / 1000ULL;
}
bool serializePayload(const JsonDocument& document, char (&buffer)[JSON_BUFFER_SIZE]) {
  if (measureJson(document) >= JSON_BUFFER_SIZE) {
    Serial.println(F("[MQTT] JSON payload is too large."));
    return false;
  }
  serializeJson(document, buffer, JSON_BUFFER_SIZE);
  return true;
}
}

MqttService::MqttService(WifiService& wifiService) : wifiService_(wifiService) {}
void MqttService::begin() {
  mqttClient_.setServer(Secrets::MQTT_HOST, Secrets::MQTT_PORT);
  mqttClient_.setSocketTimeout(AppConfig::MQTT_SOCKET_TIMEOUT_SECONDS);
  if (!mqttClient_.setBufferSize(AppConfig::MQTT_PACKET_BUFFER_SIZE)) {
    Serial.println(F("[MQTT] Failed to allocate packet buffer."));
  }
  if (Secrets::MQTT_USE_TLS) {
    mqttClient_.setClient(secureClient_);
    secureClient_.setHandshakeTimeout(AppConfig::MQTT_TLS_HANDSHAKE_TIMEOUT_SECONDS);
    if (Secrets::MQTT_CA_CERT[0] == '\0') {
      Serial.println(F("[MQTT] TLS enabled but CA certificate not configured."));
      return;
    }
    secureClient_.setCACert(Secrets::MQTT_CA_CERT);
    transportReady_ = true;
  } else {
    Serial.println(F("[MQTT] WARNING: TLS disabled."));
    mqttClient_.setClient(plainClient_);
    transportReady_ = true;
  }
}
void MqttService::loop(bool wifiConnected) {
  if (!wifiConnected) {
    if (mqttClient_.connected()) disconnectGracefully();
    hasAttemptedConnection_ = false;
    return;
  }
  if (!transportReady_) return;
  if (mqttClient_.connected()) {
    mqttClient_.loop();
    return;
  }
  const std::uint32_t nowMs = millis();
  if (hasAttemptedConnection_ &&
      nowMs - lastConnectionAttemptMs_ < AppConfig::MQTT_RECONNECT_INTERVAL_MS) return;
  hasAttemptedConnection_ = true;
  attemptConnection();
  lastConnectionAttemptMs_ = millis();
}
bool MqttService::isConnected() { return mqttClient_.connected(); }
std::uint8_t MqttService::consecutiveFailureCount() const { return consecutiveFailureCount_; }

bool MqttService::publishTelemetry(const SensorReading& reading) {
  if (!isConnected()) return false;
  JsonDocument document;
  document["schemaVersion"] = 1;
  document["deviceId"] = AppConfig::DEVICE_ID;
  const bool valid = reading.dhtValid && std::isfinite(reading.temperatureC) &&
                     std::isfinite(reading.humidityPct);
  if (valid) {
    document["temperatureC"] = reading.temperatureC;
    document["humidityPct"] = reading.humidityPct;
  } else {
    document["temperatureC"] = nullptr;
    document["humidityPct"] = nullptr;
  }
  document["lightRaw"] = reading.lightRaw;
  document["dhtValid"] = valid;
  document["uptimeMs"] = reading.sampledAtMs;
  char payload[JSON_BUFFER_SIZE];
  if (!serializePayload(document, payload)) return false;
  const String topic = MqttTopics::telemetryTopic(AppConfig::DEVICE_ID);
  const bool published = mqttClient_.publish(topic.c_str(), payload, false);
  Serial.println(published ? F("[MQTT] Telemetry published.")
                           : F("[MQTT] Telemetry publish failed."));
  return published;
}
bool MqttService::publishStatus() {
  if (!isConnected()) return false;
  JsonDocument document;
  document["schemaVersion"] = 1;
  document["deviceId"] = AppConfig::DEVICE_ID;
  if (wifiService_.isConnected()) {
    document["wifiSsid"] = wifiService_.getSsid();
    document["ipAddress"] = wifiService_.getIpAddress();
  } else {
    document["wifiSsid"] = nullptr;
    document["ipAddress"] = nullptr;
  }
  document["wifiRssiDbm"] = wifiService_.getRssiDbm();
  document["uptimeMs"] = uptimeMilliseconds();
  document["firmwareVersion"] = AppConfig::FIRMWARE_VERSION;
  char payload[JSON_BUFFER_SIZE];
  if (!serializePayload(document, payload)) return false;
  const String topic = MqttTopics::statusTopic(AppConfig::DEVICE_ID);
  const bool published = mqttClient_.publish(topic.c_str(), payload, false);
  Serial.println(published ? F("[MQTT] Status published.")
                           : F("[MQTT] Status publish failed."));
  return published;
}
bool MqttService::publishAvailability(const char* payload) {
  if (!isConnected()) return false;
  const String topic = MqttTopics::availabilityTopic(AppConfig::DEVICE_ID);
  return mqttClient_.publish(topic.c_str(), payload, true);
}
void MqttService::disconnectGracefully() {
  if (!mqttClient_.connected()) return;
  const bool published = publishAvailability("offline");
  mqttClient_.loop();
  mqttClient_.disconnect();
  Serial.println(published ? F("[MQTT] Availability offline published.")
                           : F("[MQTT] Availability offline publish failed."));
}
void MqttService::attemptConnection() {
  Serial.println(F("[MQTT] Connecting..."));
  const String clientId = String(AppConfig::DEVICE_ID) + "-client";
  const String availTopic = MqttTopics::availabilityTopic(AppConfig::DEVICE_ID);
  if (mqttClient_.connect(clientId.c_str(), Secrets::MQTT_USERNAME,
                          Secrets::MQTT_PASSWORD, availTopic.c_str(), 1, true, "offline")) {
    consecutiveFailureCount_ = 0;
    Serial.println(F("[MQTT] Connected."));
    if (publishAvailability("online")) Serial.println(F("[MQTT] Availability online published."));
    publishStatus();
    return;
  }
  if (consecutiveFailureCount_ < 255) ++consecutiveFailureCount_;
  Serial.print(F("[MQTT] Connection failed (state "));
  Serial.print(mqttClient_.state());
  Serial.println(F("). Retry scheduled."));
}
