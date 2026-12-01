# Screenshot Manifest – Bài tập lớn IoT

Deck: `Slide thuyet trinh IOT nhom 1.pptx`

Phạm vi: ESP32, DHT22, LDR, OLED, MQTT/TLS, HiveMQ Cloud, Backend, SQLite, REST, WebSocket và React Dashboard.

## Hình đã chèn theo slide

| Slide | Asset | Nguồn | Loại | Trạng thái |
|---:|---|---|---|---|
| 1 | `assets/hardware/hardware-overview.png` | Crop và cân chỉnh nhẹ từ `IMG_3785.DNG` | Ảnh phần cứng thật | Hoàn thành |
| 5 | `assets/diagrams/architecture.png` | Source firmware/backend/frontend; mã `architecture.puml` | Sơ đồ kỹ thuật | Hoàn thành |
| 7 | `assets/diagrams/domain-model.png` | Source và báo cáo DOCX; mã `domain-model.puml` | Sơ đồ kỹ thuật | Hoàn thành |
| 7 | `assets/diagrams/information-model.png` | Telemetry contract trong firmware/backend; mã `information-model.puml` | Sơ đồ kỹ thuật | Hoàn thành |
| 10 | `assets/diagrams/hardware-wiring.png` | `Pins.h`: GPIO18, GPIO34, GPIO21, GPIO22; mã `hardware-wiring.puml` | Sơ đồ kỹ thuật | Hoàn thành |
| 10 | `assets/hardware/hardware-overview.png` | `IMG_3785.DNG` | Ảnh phần cứng thật | Hoàn thành |
| 10 | `assets/hardware/oled-display.png` | Crop trực tiếp từ `IMG_3785.DNG` | Ảnh OLED thật | Hoàn thành |
| 11 | `assets/dashboard/dashboard-overview.png` | React Dashboard thật, Backend/ESP32 đang online | Screenshot ứng dụng thật | Hoàn thành |
| 12 | `assets/hardware/hardware-overview.png` | `IMG_3785.DNG` | Ảnh phần cứng thật | Hoàn thành |
| 12 | `assets/hardware/ldr-sensor.png` | Crop trực tiếp từ `IMG_3785.DNG` | Ảnh LDR thật | Hoàn thành |
| 12 | `assets/dashboard/light-chart.png` | Dashboard thật, 1.800 telemetry gần nhất | Screenshot dữ liệu thật | Hoàn thành |
| 13 | `assets/dashboard/sensor-temperature-humidity-charts.png` | Dashboard thật | Screenshot dữ liệu thật | Hoàn thành |
| 13 | `assets/dashboard/light-chart.png` | Dashboard thật; `lightRaw` ADC | Screenshot dữ liệu thật | Hoàn thành |
| 14 | `assets/dashboard/dashboard-overview.png` | React Dashboard thật, khu vực điều khiển được ẩn bằng toggle có sẵn | Screenshot ứng dụng thật | Hoàn thành |
| 15 | `assets/evidence/backend-mqtt-log.png` | `mqttConnected` từ `/api/status` + subscriber chỉ đọc cùng HiveMQ topic, 6 message thật | Bằng chứng MQTT/Backend | Hoàn thành |
| 15 | `assets/evidence/sqlite-telemetry.png` | Truy vấn read-only `sensor_readings` trong database thật | Bằng chứng SQLite | Hoàn thành |
| 15 | `assets/evidence/telemetry-api-response.png` | `GET /api/telemetry/latest` từ Backend local | Bằng chứng REST API | Hoàn thành |

## Chỉnh sửa nội dung không dùng screenshot

- Slide 8: đối chiếu đủ 6 IoT Levels và đánh dấu hệ thống thuộc Level 2.
- Slide 12: giữ nguyên vị trí video, hiển thị `VIDEO DEMO – SẼ BỔ SUNG SAU`.
- Slide 15: ba khung bằng chứng dùng dữ liệu thật, không dùng mock.

## Xử lý và bảo mật

- DNG được decode theo camera white balance, chỉ tăng nhẹ sáng, tương phản và độ sắc nét; không thêm, xóa hoặc thay đổi linh kiện/OLED.
- Biểu đồ được crop từ screenshot thật; không chỉnh sửa số liệu.
- Tên SSID được thay bằng nhãn `Wi-Fi đã kết nối` trong screenshot công khai; trạng thái kết nối và RSSI không bị làm giả.
- Password, MQTT username, token và secret không xuất hiện trong asset.

## Bằng chứng chưa bổ sung

- Video demo: chưa chèn theo yêu cầu; người dùng sẽ bổ sung sau.
- Tooltip timestamp khi hover: không chụp riêng; timestamp thật đã được chứng minh qua SQLite và REST API.
