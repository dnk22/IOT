# Source code Bài tập lớn IoT — ESP32, DHT22, LDR, OLED

Đây là bộ source **độc lập, chỉ giám sát**, được tách từ repository `dnk22/IOT` tại commit `88a1a24`. Các thư mục Firmware, Backend, Frontend và Shared gốc bên ngoài thư mục này không bị sửa.

## Phạm vi

- ESP32 đọc DHT22 (nhiệt độ °C và độ ẩm %RH) tại GPIO18, LDR (ADC raw 0–4095) tại GPIO34 mỗi khoảng 2 giây.
- OLED I2C (GPIO21 SDA, GPIO22 SCL) chỉ hiển thị ba đại lượng bằng tiếng Việt có dấu.
- MQTT/TLS qua HiveMQ Cloud: `iot/esp32_01/telemetry`, `iot/esp32_01/status`, `iot/esp32_01/availability` (retained + LWT).
- Backend Node.js/TypeScript nhận telemetry/status, xử lý EMA, lưu SQLite tối đa 10.000 bản ghi, cung cấp REST API và WebSocket.
- React Dashboard hiển thị Device Presence, MQTT, Wi-Fi/RSSI, ba sensor card và ba biểu đồ realtime.
- Không có Relay, Fan, Buzzer, Manual Control, Automation, command/config MQTT hay các API điều khiển.

## Cấu trúc

```text
source-code-bai-tap-lon/
├── firmware/       # PlatformIO, cảm biến, OLED và MQTT
├── backend/        # Node.js/TypeScript + SQLite + WebSocket
├── frontend/       # React/Vite Dashboard chỉ giám sát
├── shared/         # MQTT topics/types phục vụ giám sát
└── README.md
```

## Cài đặt và chạy

**Backend** (Node.js/npm):
```bash
cd source-code-bai-tap-lon/backend
cp .env.example .env
# Điền MQTT_HOST, MQTT_PORT, MQTT_USERNAME và MQTT_PASSWORD
npm ci
npm run build
npm run dev
```
Mặc định Backend tại `http://localhost:3000` và database riêng `source-code-bai-tap-lon/database/iot-btl.db`. `npm run dev` không tự xóa telemetry.

**Frontend**:
```bash
cd source-code-bai-tap-lon/frontend
npm ci
npm run build
npm run dev
```
Vite tại `http://localhost:5173`, proxy `/api` và `/ws` tới `http://localhost:3000`.

**Firmware** (PlatformIO):
```bash
cd source-code-bai-tap-lon/firmware
cp include/Secrets.example.h include/Secrets.h
# Điền cấu hình Wi-Fi, HiveMQ Cloud và chứng chỉ CA phù hợp
pio run
pio run -t upload
pio device monitor -b 115200
```
Không commit `Secrets.h` và `.env` thực tế.

## REST & MQTT

REST: `GET /api/health`, `GET /api/status`, `GET /api/telemetry/latest`, `GET /api/telemetry/recent?limit=1800`, `GET /api/telemetry/history?from=<epochMs>&to=<epochMs>`. WebSocket: `/ws` (telemetry/status).

ESP32 MQTT client ID: `esp32_01-client`. Backend client ID: `iot-btl-backend`. DHT22 invalid được biểu diễn bằng `dhtValid=false` và hai trường nhiệt độ/độ ẩm bằng null; LDR là ADC raw, **không phải lux**.

## Kiểm thử cần thực hiện

1. Build Firmware bằng PlatformIO và xác nhận OLED ba dòng tiếng Việt, không có Quạt/Còi.
2. Typecheck/build Backend và Frontend, kiểm tra status payload tối giản.
3. Kiểm tra MQTT, SQLite, telemetry mỗi ~2 giây và khôi phục dữ liệu sau reload.
4. Rút ESP32 để xác minh retained LWT và phân biệt DEVICE OFFLINE với MQTT CONNECTED.
5. Kiểm tra Frontend không có toggle hay chức năng Manual/Automation.

**Chưa xác nhận phần cứng trên nhánh này.** Đề nghị Codex kiểm thử sau khi checkout branch.

**Tránh chạy đồng thời Firmware BTL và tiểu luận trên cùng ESP32.** Nếu chạy hai Backend trên cùng broker, cần các cổng HTTP riêng, client ID riêng và database riêng.

## An toàn phần cứng

Firmware BTL không khởi tạo chân GPIO25/26 và không điều khiển relay. Khi nạp bản BTL lên mô hình còn đấu nối Fan/Buzzer, **ngắt nguồn relay và tải trước khi thử nghiệm** để tránh trạng thái tín hiệu không xác định; bản BTL chỉ yêu cầu ESP32, DHT22, LDR và OLED.
