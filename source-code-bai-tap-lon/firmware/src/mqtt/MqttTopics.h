#pragma once
#include <Arduino.h>
namespace MqttTopics {
inline String telemetryTopic(const char* deviceId) {
  return String("iot/") + deviceId + "/telemetry";
}
inline String statusTopic(const char* deviceId) {
  return String("iot/") + deviceId + "/status";
}
inline String availabilityTopic(const char* deviceId) {
  return String("iot/") + deviceId + "/availability";
}
}
