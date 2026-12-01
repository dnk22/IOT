#pragma once
#include <PubSubClient.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <cstdint>
#include "models/Models.h"

class WifiService;
class MqttService {
 public:
  explicit MqttService(WifiService& wifiService);
  void begin();
  void loop(bool wifiConnected);
  bool isConnected();
  std::uint8_t consecutiveFailureCount() const;
  bool publishTelemetry(const SensorReading& reading);
  bool publishStatus();
  void disconnectGracefully();
 private:
  void attemptConnection();
  bool publishAvailability(const char* payload);
  WifiService& wifiService_;
  WiFiClient plainClient_;
  WiFiClientSecure secureClient_;
  PubSubClient mqttClient_;
  std::uint32_t lastConnectionAttemptMs_ = 0;
  std::uint8_t consecutiveFailureCount_ = 0;
  bool hasAttemptedConnection_ = false;
  bool transportReady_ = false;
};
