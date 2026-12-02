# TIỂU LUẬN IoT – Hệ thống giám sát và điều khiển phòng thông minh với ESP32

Dự án xây dựng hệ thống IoT sử dụng **ESP32 + DHT22 + LDR + OLED + relay điều khiển quạt/còi**, kết nối **HiveMQ Cloud (MQTT/TLS)**, **Backend Node.js/TypeScript + SQLite** và **Dashboard React/Vite**. Ngoài giám sát thời gian thực, hệ thống hỗ trợ **Manual Control**, **Automation Rule Engine chạy cục bộ trên ESP32**, đồng bộ cấu hình có xác nhận và theo dõi trạng thái thiết bị.

> **Phạm vi README này:** source code **tiểu luận** nằm ở các thư mục gốc \`firmware/\`, \`backend/\`, \`frontend/\`, \`shared/\`. Bộ source giám sát tinh giản dành cho Bài tập lớn nằm tại [\`source-code-bai-tap-lon/\`](source-code-bai-tap-lon/README.md) và có hướng dẫn riêng.

## 1. Kiến trúc tổng thể

\`\`\`text
DHT22 / LDR ──> ESP32 ──> OLED (hiển thị tại chỗ)
                    │
                    ├── Automation (xử lý cục bộ) ──> Relay ──> Quạt / Còi
                    │
             Wi-Fi / MQTT-TLS
                    │
                HiveMQ Cloud
                    │
          Backend Node.js / TypeScript
          ├── MQTT telemetry, status, ACK, LWT
          ├── EMA / SQLite
          ├── Automation config + REST API
          └── WebSocket
                    │
              Dashboard React/Vite
              ├── Cảm biến & biểu đồ thời gian thực
              ├── Trạng thái ESP32 / MQTT
              ├── Điều khiển thủ công + Resume
              └── Tạo / sửa / bật / tắt Automation Rule
\`\`\`

**Luồng dữ liệu:** ESP32 lấy mẫu cảm biến khoảng **2 giây/lần**, hiển thị lên OLED và gửi telemetry qua MQTT. Backend kiểm tra dữ liệu, tính EMA, lưu vào SQLite rồi phát WebSocket; Frontend tải lịch sử bằng REST và nhận cập nhật mới qua WebSocket.

**Luồng điều khiển:** Dashboard gọi REST → Backend publish MQTT command/config → ESP32 xử lý → ESP32 gửi ACK và status → Backend thông báo kết quả mới cho Dashboard. HTTP **202 chỉ xác nhận Backend đã gửi lệnh lên MQTT**, không đồng nghĩa relay đã chuyển trạng thái; trạng thái ESP32 báo về là nguồn xác nhận chính.

## 2. Chức năng chính

- **Giám sát:** nhiệt độ (°C), độ ẩm (%RH) từ DHT22 và ánh sáng qua LDR (ADC thô **0–4095**, không phải lux); dữ liệu cảm biến lỗi được biểu diễn phù hợp.
- **OLED:** hiển thị trực tiếp thông số cảm biến cùng trạng thái quạt/còi.
- **Telemetry:** MQTT/TLS, lưu dữ liệu SQLite (giới hạn mặc định **10.000** bản ghi), REST và WebSocket; hỗ trợ EMA trên dữ liệu hiển thị.
- **Manual Control:** điều khiển quạt/còi riêng lẻ, có ACK và status từ ESP32.
- **Automation:** rule gồm **một điều kiện** (nhiệt độ/độ ẩm/ánh sáng; toán tử \`>\`, \`>=\`, \`<\`, \`<=\`; ngưỡng) và **một hành động** (Fan/Buzzer ON/OFF). Giới hạn hiện tại **16 rule**.
- **Manual Override:** ưu tiên riêng theo từng actuator, không có một công tắc MANUAL/AUTO toàn hệ thống; nút **Resume Automation** bỏ override cho đúng actuator được chọn.
- **Đồng bộ cấu hình:** Backend lưu rule trong SQLite, publish snapshot MQTT retained (QoS 1), ESP32 xác nhận version và lưu snapshot vào NVS.
- **Hoạt động offline:** rule đã đồng bộ có thể được ESP32 đánh giá cục bộ khi Backend/MQTT không khả dụng; việc điều khiển mới từ Dashboard cần kết nối.
- **Device Presence:** phân biệt \`ONLINE\`, \`OFFLINE\`, \`UNKNOWN\` của ESP32 với trạng thái kết nối MQTT của Backend; sử dụng retained availability và MQTT Last Will and Testament (LWT).

## 3. Cấu trúc thư mục

\`\`\`text
IOT/
├── firmware/
│   ├── include/                   # AppConfig.h, Pins.h, Secrets.example.h
│   ├── src/
│   │   ├── sensors/               # DHT22, LDR
│   │   ├── display/               # OLED + bộ render tiếng Việt
│   │   ├── network/               # Wi-Fi
│   │   ├── mqtt/                  # Telemetry, Status, Command, Config, ACK
│   │   ├── actuators/             # Relay Fan/Buzzer
│   │   ├── automation/            # Rule Engine + NVS + Override
│   │   └── main.cpp
│   └── platformio.ini
├── backend/
│   ├── src/
│   │   ├── api/                   # REST controllers và routes
│   │   ├── automation/            # Capabilities
│   │   ├── config/                # Cấu hình .env
│   │   ├── database/              # SQLite schema
│   │   ├── mqtt/                  # MQTT client + handlers
│   │   ├── processing/            # EMA
│   │   ├── repositories/          # Telemetry, Status, Automation
│   │   ├── services/              # Business logic
│   │   ├── websocket/             # Realtime broadcasts
│   │   └── index.ts
│   ├── scripts/                   # Smoke tests, reset telemetry (thủ công)
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/                   # Trang chính / WebSocket Provider
│   │   ├── features/telemetry/    # Cards + 3 biểu đồ
│   │   ├── features/control/      # Manual Control
│   │   ├── features/automation/   # Automation Panel / Rule Modal
│   │   ├── features/device/       # Fan/Buzzer Status
│   │   ├── hooks/
│   │   └── services/              # REST + WebSocket clients
│   └── package.json
├── shared/src/                    # MQTT contract và topic helpers dùng chung
├── database/                      # SQLite runtime (không commit DB thật)
├── Tiểu luận/                     # Tư liệu báo cáo và ảnh minh chứng
└── source-code-bai-tap-lon/       # Bản BTL độc lập, có README riêng
\`\`\`

## 4. Phần cứng và GPIO

| Thành phần | ESP32 | Ghi chú |
|---|---|---|
| DHT22 – DATA | GPIO18 | Nhiệt độ / độ ẩm |
| LDR – AO | GPIO34 | ADC input-only, giá trị 0–4095 |
| OLED – SDA | GPIO21 | I2C |
| OLED – SCL | GPIO22 | I2C |
| Fan relay | **GPIO25 theo \`firmware/include/Pins.h\`** | Relay active LOW |
| Buzzer relay | **GPIO26 theo \`firmware/include/Pins.h\`** | Relay active LOW |

Nguồn cảm biến/OLED dùng theo thông số module, cùng mass GND với ESP32. Relay/tải phải được cấp nguồn đúng định mức.

**Cần kiểm tra trước khi đấu nối hoặc flash:** một số ảnh Dashboard thực nghiệm trước đó ghi **Fan = GPIO26, Buzzer = GPIO25**, ngược với \`Pins.h\` và \`backend/src/automation/capabilities.ts\` tại branch này (**Fan = GPIO25, Buzzer = GPIO26**). README ghi theo **source hiện tại**, không khẳng định ảnh cũ phản ánh cấu hình chân thực tế. Đối chiếu dây nối, tên kênh relay và mã nguồn trước khi chạy tải; không tự đổi GPIO chỉ dựa vào ảnh chụp.

## 5. Chuẩn bị môi trường

- Máy có **Git, Node.js 22 và npm** (khuyến nghị), dùng các lockfile hiện có.
- **PlatformIO** (VS Code extension hoặc CLI) để build/flash ESP32.
- ESP32, cáp USB dữ liệu, DHT22, LDR, OLED SSD1306 I2C, module relay và quạt/còi.
- Wi-Fi có Internet; tài khoản và thông tin broker **HiveMQ Cloud** (MQTT/TLS, thường dùng cổng 8883).

Chạy source tiểu luận ở **thư mục gốc**, không chạy nhầm bản BTL trong \`source-code-bai-tap-lon/\`.

### 5.1. Backend (Terminal 1)

Từ thư mục gốc repo:

\`\`\`bash
cd backend
cp .env.example .env
npm ci
npm run typecheck
npm run dev
\`\`\`

Sửa file \`backend/.env\` theo cấu hình thực tế:

\`\`\`dotenv
PORT=3000
MQTT_HOST=your-cluster.s1.eu.hivemq.cloud
MQTT_PORT=8883
MQTT_USERNAME=your-username
MQTT_PASSWORD=your-password
MQTT_CLIENT_ID=iot-smart-room-backend
DEVICE_ID=esp32_01
DEVICE_OFFLINE_TIMEOUT_MS=15000
MAX_TELEMETRY_ROWS=10000
DATABASE_PATH=../database/iot-smart-room.db
\`\`\`

Mặc định Backend chạy tại **http://localhost:3000**; SQLite lưu ở \`database/iot-smart-room.db\` tính từ root repo. Đừng commit \`.env\` thật.

**Lưu ý dữ liệu:** \`npm run dev\` **không tự động reset telemetry**. Riêng \`npm run reset:telemetry\` gọi script **xóa dữ liệu trong bảng \`sensor_readings\`**; không chạy nếu cần giữ lịch sử để báo cáo.

### 5.2. Frontend (Terminal 2)

\`\`\`bash
cd frontend
npm ci
npm run typecheck
npm run dev
\`\`\`

Mở **http://localhost:5173**. Vite proxy \`/api\` tới Backend tại \`http://localhost:3000\` và \`/ws\` tới WebSocket ở cùng cổng. Màn hình có nút **“Hiện khu vực điều khiển”** để bật/tắt phần Manual/Automation; trạng thái hiển thị được lưu trong \`localStorage\`.

### 5.3. Firmware ESP32 (PlatformIO)

\`\`\`bash
cd firmware
cp include/Secrets.example.h include/Secrets.h
\`\`\`

Điền Wi-Fi, broker MQTT, tài khoản và **CA certificate PEM hợp lệ** vào \`include/Secrets.h\`. Khi \`MQTT_USE_TLS=true\` nhưng \`MQTT_CA_CERT\` chưa cấu hình, Firmware không thể thiết lập MQTT/TLS.

\`\`\`bash
pio run -e esp32dev
pio run -e esp32dev -t upload
pio device monitor -b 115200
\`\`\`

Nếu cần chọn cổng trên macOS:

\`\`\`bash
pio device list
# Ví dụ: pio run -e esp32dev -t upload --upload-port /dev/cu.usbserial-0001
\`\`\`

Thay port ví dụ bằng cổng thực tế. **Không commit \`Secrets.h\`**.

**Thứ tự chạy gợi ý:** cấu hình MQTT → mở Backend → mở Dashboard → flash/chạy ESP32 → quan sát Serial, OLED, telemetry và status.

## 6. Các MQTT topic chính

Với \`DEVICE_ID=esp32_01\`:

| Topic | Hướng | Mục đích |
|---|---|---|
| \`iot/esp32_01/telemetry\` | ESP32 → Backend | \`temperatureC\`, \`humidityPct\`, \`lightRaw\`, \`dhtValid\`, \`uptimeMs\` |
| \`iot/esp32_01/status\` | ESP32 → Backend | Wi-Fi/RSSI, Fan/Buzzer, nguồn điều khiển, rule runtime, version |
| \`iot/esp32_01/availability\` | ESP32 → Broker/Backend | \`online\` / \`offline\`, retained + LWT |
| \`iot/esp32_01/command\` | Backend → ESP32 | Manual Control / Resume Automation |
| \`iot/esp32_01/command/ack\` | ESP32 → Backend | Kết quả xử lý command |
| \`iot/esp32_01/config\` | Backend → ESP32 | Snapshot Automation \`configVersion\`, QoS 1, retained |
| \`iot/esp32_01/config/ack\` | ESP32 → Backend | Xác nhận/khước từ version |

\`receivedAtMs\` là thời điểm **Backend tiếp nhận và lưu**, không phải trường ESP32 gửi trong MQTT telemetry.

## 7. REST API và WebSocket

Backend tại \`http://localhost:3000\`:

| Method | Endpoint | Mục đích |
|---|---|---|
| GET | \`/api/health\` | Kiểm tra HTTP Backend |
| GET | \`/api/status\` | Device Presence, MQTT, trạng thái actuator |
| GET | \`/api/telemetry/latest\` | Bản ghi cảm biến mới nhất |
| GET | \`/api/telemetry/recent?limit=1800\` | Dữ liệu gần đây (mặc định 1800, tối đa 5000) |
| GET | \`/api/telemetry/history?from=<epochMs>&to=<epochMs>&limit=20000\` | Lịch sử trong khoảng thời gian (tối đa 20000) |
| POST | \`/api/control\` | Điều khiển một actuator |
| POST | \`/api/control/resume-automation\` | Bỏ Manual Override theo actuator |
| GET | \`/api/automation\` | Cấu hình + runtime state |
| GET | \`/api/automation/capabilities\` | Sensor/operator/actuator/limits |
| PATCH | \`/api/automation/enabled\` | Bật/tắt toàn bộ Automation |
| POST | \`/api/automation/rules\` | Tạo rule |
| PUT | \`/api/automation/rules/:id\` | Cập nhật rule |
| PATCH | \`/api/automation/rules/:id/enabled\` | Bật/tắt rule |
| DELETE | \`/api/automation/rules/:id\` | Xóa rule |

Ví dụ kiểm tra an toàn (không điều khiển tải):

\`\`\`bash
curl http://localhost:3000/api/health
curl http://localhost:3000/api/status
curl "http://localhost:3000/api/telemetry/recent?limit=20"
curl http://localhost:3000/api/automation
\`\`\`

Payload Manual Control phải chứa \`target: "FAN" | "BUZZER"\` và **cả hai** trường boolean \`fanOn\`, \`buzzerOn\`. Payload Resume là \`{ "actuator": "FAN" }\` hoặc \`{ "actuator": "BUZZER" }\`. Các API thay đổi trạng thái có **tác động vật lý** đến relay/tải nếu ESP32 đang online.

WebSocket \`ws://localhost:3000/ws\` phát các sự kiện \`telemetry\`, \`status\`, \`commandAck\`, \`automation\` theo thay đổi tương ứng.

## 8. Cơ chế Automation và ưu tiên điều khiển

Mỗi rule có \`name\`, \`enabled\`, \`condition\` (sensor/operator/threshold) và \`action\` (actuator/state). ESP32 xử lý trạng thái runtime:

| State | Ý nghĩa |
|---|---|
| \`DISABLED\` | Rule bị tắt hoặc master Automation bị tắt |
| \`INACTIVE\` | Điều kiện không thỏa, không giữ claim |
| \`ACTIVE\` | Điều kiện thỏa, rule đang giữ claim |
| \`RELEASING\` | Điều kiện vừa không thỏa; giữ claim thêm **5 giây** trước khi nhả |

Nếu nhiều rule cùng áp dụng một actuator, rule có \`createdSequence\` mới hơn thắng. Resolver xác định trạng thái theo ưu tiên:

\`\`\`text
Manual Override (theo từng actuator)
        ↓ nếu không override
Automation claim đang ACTIVE / RELEASING
        ↓ nếu không có claim
Manual base state
\`\`\`

**Config Sync:** Backend duy trì \`configVersion\`, ESP32 lưu bản đầy đủ vào NVS namespace \`automation\`, key \`config\`. Sync state trên Backend: \`PENDING\`, \`SYNCED\`, \`ERROR\`; ACK/status của ESP32 mới xác nhận bản cấu hình đã áp dụng. ESP32 từ chối version cũ và snapshot khác nội dung nhưng trùng version. Khi mất Backend/broker, cấu hình đã lưu vẫn có thể được Automation Engine xử lý cục bộ.

**Device Presence:** \`OFFLINE\` là khi Backend còn kết nối broker nhưng nhận được availability offline hoặc xác định thiết bị mất kết nối; \`UNKNOWN\` khi Backend không thể quan sát broker đáng tin cậy. MQTT Backend \`CONNECTED\` **không có nghĩa ESP32 \`ONLINE\`**.

## 9. Kiểm tra và thử nghiệm

### Kiểm tra code

\`\`\`bash
# Terminal tại backend/
npm run typecheck
npm run build
npm run verify

# Terminal tại frontend/
npm run typecheck
npm run build

# Terminal tại firmware/
pio run -e esp32dev
\`\`\`

\`backend npm run verify\` chạy bộ smoke test, sử dụng cơ sở dữ liệu tạm để kiểm tra schema, telemetry, Automation, MQTT handlers và logic liên quan; đây **không phải** bằng chứng tự động cho relay vật lý.

### Checklist kiểm thử với ESP32 thật

1. Cảm biến DHT22 và LDR xuất hiện trên OLED/Serial, cập nhật khoảng 2 giây.
2. MQTT và Backend nhận telemetry; SQLite có bản ghi thật; biểu đồ Web cập nhật.
3. Manual ON/OFF cho Fan và Buzzer: quan sát **relay thật và status ESP32 trả về**.
4. Tạo rule an toàn, chờ đồng bộ \`SYNCED\`, cho điều kiện thỏa → \`ACTIVE\` → actuator phản hồi.
5. Khi rule đang điều khiển: Manual Override → Resume Automation → trạng thái theo claim.
6. Đưa điều kiện không thỏa để quan sát \`RELEASING\` và khoảng nhả 5 giây.
7. Ngắt kết nối Backend/MQTT (không rút nguồn ESP32) để kiểm tra Automation chạy cục bộ; thử reboot để kiểm tra khôi phục cấu hình NVS.
8. Ngắt ESP32 để kiểm tra presence \`OFFLINE\` với Backend MQTT vẫn connected; ngắt kết nối broker của Backend để kiểm tra \`UNKNOWN\`.
9. Kết thúc test: disable/xóa **rule thử nghiệm** và đưa tải về trạng thái an toàn, không sửa/xóa rule người dùng khác.

Có thể đối chiếu hình thực nghiệm tại [\`Tiểu luận/assets/evidence/\`](Ti%E1%BB%83u%20lu%E1%BA%ADn/assets/evidence/).

## 10. Lưu ý vận hành và bảo mật

- Không commit \`backend/.env\`, \`firmware/include/Secrets.h\`, mật khẩu Wi-Fi, MQTT password, chứng chỉ khóa riêng hoặc database runtime.
- Không chạy **hai Backend** trên cùng port/SQLite, hoặc hai ESP32 MQTT clients cùng \`clientId\`. Firmware BTL và tiểu luận đều dùng \`esp32_01\` theo mặc định; **không flash/chạy đồng thời cho cùng thiết bị**.
- Relay active LOW; cần nguồn, cách ly và nối GND phù hợp. **Ngắt nguồn tải trước khi thay dây**. Không thử tải điện lưới khi chưa có biện pháp an toàn điện.
- Nếu Dashboard báo \`OFFLINE\`, dữ liệu biểu đồ là **dữ liệu gần nhất**, không phải dữ liệu mới đang cập nhật.
- Khi chụp chứng cứ, không tạo telemetry hay ACK giả và không lộ credential.

---

**Đồ án học phần IoT và Ứng dụng – PTIT.** Các báo cáo và slide nằm trong thư mục \`Tiểu luận/\`. Bộ source Bài tập lớn được tách riêng tại [\`source-code-bai-tap-lon/\`](source-code-bai-tap-lon/README.md).
