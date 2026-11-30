import { writeFile } from 'node:fs/promises';
import { connect } from '../../backend/node_modules/mqtt/build/index.js';

const outputPath = process.argv[2] ?? '/tmp/backend-mqtt-evidence.txt';
const deviceId = process.env.DEVICE_ID || 'esp32_01';
const telemetryTopic = `iot/${deviceId}/telemetry`;
const lines = [];
let previousReceivedAt = null;
let messageCount = 0;
let finished = false;

function timestamp() {
  return new Date().toISOString().replace('T', ' ').replace('Z', ' UTC');
}

async function finish(exitCode = 0) {
  if (finished) return;
  finished = true;
  await writeFile(outputPath, `${lines.join('\n')}\n`, 'utf8');
  client.end(true, {}, () => process.exit(exitCode));
}

const client = connect(`mqtts://${process.env.MQTT_HOST}:${process.env.MQTT_PORT || 8883}`, {
  clientId: `iot-report-evidence-${Date.now()}`,
  username: process.env.MQTT_USERNAME,
  password: process.env.MQTT_PASSWORD,
  clean: true,
  reconnectPeriod: 0,
  connectTimeout: 10_000,
  rejectUnauthorized: true,
});

client.on('connect', () => {
  lines.push(`${timestamp()}  [MQTT] Connected to HiveMQ Cloud using TLS`);
  client.subscribe(telemetryTopic, { qos: 0 }, (error) => {
    if (error) {
      lines.push(`${timestamp()}  [MQTT] Subscription failed`);
      void finish(1);
      return;
    }
    lines.push(`${timestamp()}  [MQTT] Subscribed: iot/<device>/telemetry`);
  });
});

client.on('message', (topic, payload) => {
  if (topic !== telemetryTopic) return;
  try {
    const telemetry = JSON.parse(payload.toString('utf8'));
    const receivedAt = Date.now();
    const cadence = previousReceivedAt === null ? '--' : `${receivedAt - previousReceivedAt} ms`;
    previousReceivedAt = receivedAt;
    messageCount += 1;
    lines.push(
      `${timestamp()}  [Telemetry ${messageCount}] ` +
      `T=${Number(telemetry.temperatureC).toFixed(1)} C  ` +
      `H=${Number(telemetry.humidityPct).toFixed(1)} %  ` +
      `Light=${telemetry.lightRaw} ADC  cadence=${cadence}`,
    );
    if (messageCount >= 6) void finish();
  } catch {
    lines.push(`${timestamp()}  [Telemetry] Invalid JSON dropped`);
  }
});

client.on('error', (error) => {
  lines.push(`${timestamp()}  [MQTT] Error: ${error.code || 'connection failed'}`);
  void finish(1);
});

setTimeout(() => {
  lines.push(`${timestamp()}  [MQTT] Capture timeout after ${messageCount} messages`);
  void finish(messageCount > 0 ? 0 : 1);
}, 20_000).unref();
