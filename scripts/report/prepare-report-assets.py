from __future__ import annotations

import json
import sqlite3
import urllib.request
from pathlib import Path

import rawpy
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFont, ImageOps


ROOT = Path(__file__).resolve().parents[2]
REPORT_DIR = ROOT / "Bài tập lớn"
ASSETS_DIR = REPORT_DIR / "assets"
HARDWARE_DIR = ASSETS_DIR / "hardware"
DASHBOARD_DIR = ASSETS_DIR / "dashboard"
EVIDENCE_DIR = ASSETS_DIR / "evidence"
SOURCE_SCREENSHOT = DASHBOARD_DIR / "dashboard-overview.png"
MQTT_CAPTURE = Path("/tmp/backend-mqtt-evidence.txt")
DATABASE = ROOT / "database" / "iot-smart-room.db"
API_URL = "http://127.0.0.1:3000/api/telemetry/latest"
STATUS_URL = "http://127.0.0.1:3000/api/status"

MONO_FONT = "/System/Library/Fonts/Menlo.ttc"
SANS_FONT = "/System/Library/Fonts/Supplemental/Arial.ttf"
BACKGROUND = "#07111f"
PANEL = "#101d31"
TEXT = "#d9e5f5"
MUTED = "#8aa0b9"
CYAN = "#36d8ff"
GREEN = "#4ee4a9"
ORANGE = "#ffad4f"


def ensure_directories() -> None:
    for directory in (HARDWARE_DIR, DASHBOARD_DIR, EVIDENCE_DIR):
        directory.mkdir(parents=True, exist_ok=True)


def fit_inside(image: Image.Image, size: tuple[int, int]) -> Image.Image:
    fitted = image.copy()
    fitted.thumbnail(size, Image.Resampling.LANCZOS)
    return fitted


def contain_on_canvas(
    image: Image.Image,
    size: tuple[int, int],
    background: str = BACKGROUND,
) -> Image.Image:
    canvas = Image.new("RGB", size, background)
    fitted = fit_inside(image.convert("RGB"), size)
    x = (size[0] - fitted.width) // 2
    y = (size[1] - fitted.height) // 2
    canvas.paste(fitted, (x, y))
    return canvas


def prepare_hardware_images() -> None:
    source = REPORT_DIR / "IMG_3785.DNG"
    with rawpy.imread(str(source)) as raw:
        rgb = raw.postprocess(
            use_camera_wb=True,
            output_color=rawpy.ColorSpace.sRGB,
            output_bps=8,
            no_auto_bright=False,
        )

    image = Image.fromarray(rgb)
    image = ImageEnhance.Brightness(image).enhance(1.10)
    image = ImageEnhance.Contrast(image).enhance(1.08)
    image = ImageEnhance.Color(image).enhance(1.02)
    image = ImageEnhance.Sharpness(image).enhance(1.12)

    # The source is portrait. This crop retains ESP32, DHT22, LDR and OLED,
    # then uses narrow side padding to reach a slide-friendly 16:9 frame.
    overview_crop = image.crop((0, 700, 3024, 2500))
    overview = contain_on_canvas(overview_crop, (3200, 1800), "#15120f")
    overview.save(HARDWARE_DIR / "hardware-overview.png", optimize=True)

    oled_crop = image.crop((2050, 1780, 3024, 2750))
    oled_crop = ImageEnhance.Contrast(oled_crop).enhance(1.12)
    oled_crop = ImageEnhance.Sharpness(oled_crop).enhance(1.22)
    oled = contain_on_canvas(oled_crop, (1600, 1200), "#15120f")
    oled.save(HARDWARE_DIR / "oled-display.png", optimize=True)

    ldr_crop = image.crop((1370, 1260, 2200, 2130))
    ldr = contain_on_canvas(ldr_crop, (1200, 1000), "#15120f")
    ldr.save(HARDWARE_DIR / "ldr-sensor.png", optimize=True)


def prepare_dashboard_images() -> None:
    source = Image.open(SOURCE_SCREENSHOT).convert("RGB")

    background = Image.new("RGB", source.size, source.getpixel((0, 0)))
    bbox = ImageChops.difference(source, background).getbbox()
    if bbox is None:
        raise RuntimeError("Dashboard screenshot contains no visible content.")
    left, top, right, bottom = bbox
    margin = 24
    dashboard = source.crop(
        (
            max(0, left - margin),
            max(0, top - margin),
            min(source.width, right + margin),
            min(source.height, bottom + margin),
        )
    )
    dashboard.save(SOURCE_SCREENSHOT, optimize=True)

    humidity = source.crop((340, 300, 960, 570))
    temperature = source.crop((340, 575, 1580, 960))
    light = source.crop((960, 300, 1580, 570))

    combined = Image.new("RGB", (1600, 900), BACKGROUND)
    humidity_fitted = fit_inside(humidity, (900, 390))
    temperature_fitted = fit_inside(temperature, (1540, 465))
    combined.paste(humidity_fitted, ((1600 - humidity_fitted.width) // 2, 15))
    combined.paste(
        temperature_fitted,
        ((1600 - temperature_fitted.width) // 2, 420),
    )
    combined.save(
        DASHBOARD_DIR / "sensor-temperature-humidity-charts.png",
        optimize=True,
    )

    light_canvas = contain_on_canvas(light, (1600, 900), BACKGROUND)
    light_canvas.save(DASHBOARD_DIR / "light-chart.png", optimize=True)


def terminal_image(title: str, subtitle: str, lines: list[str], output: Path) -> None:
    width, height = 1800, 1000
    image = Image.new("RGB", (width, height), BACKGROUND)
    draw = ImageDraw.Draw(image)
    title_font = ImageFont.truetype(SANS_FONT, 42)
    subtitle_font = ImageFont.truetype(SANS_FONT, 25)
    mono_font = ImageFont.truetype(MONO_FONT, 25)
    small_font = ImageFont.truetype(MONO_FONT, 20)

    draw.rounded_rectangle((45, 45, width - 45, height - 45), 24, fill=PANEL, outline="#29405f", width=3)
    draw.ellipse((82, 82, 104, 104), fill="#ff5f57")
    draw.ellipse((116, 82, 138, 104), fill="#febc2e")
    draw.ellipse((150, 82, 172, 104), fill="#28c840")
    draw.text((210, 72), title, font=title_font, fill=TEXT)
    draw.text((84, 132), subtitle, font=subtitle_font, fill=MUTED)
    draw.line((84, 180, width - 84, 180), fill="#29405f", width=2)

    y = 215
    for index, line in enumerate(lines):
        color = TEXT
        if "Connected" in line or "dhtValid" in line or "| 1" in line:
            color = GREEN
        elif "Telemetry" in line or "temperatureC" in line or "SELECT" in line:
            color = CYAN
        elif "Light=" in line or '"lightRaw"' in line:
            color = ORANGE
        font = small_font if len(line) > 112 else mono_font
        draw.text((84, y), line, font=font, fill=color)
        y += 68 if index < 2 else 62
        if y > height - 90:
            break

    image.save(output, optimize=True)


def prepare_evidence_images() -> None:
    mqtt_lines = MQTT_CAPTURE.read_text(encoding="utf-8").splitlines()
    with urllib.request.urlopen(STATUS_URL, timeout=5) as response:
        status = json.load(response)
    mqtt_lines.insert(
        2,
        "Backend /api/status  "
        f"mqttConnected={str(status['mqttConnected']).lower()}",
    )
    terminal_image(
        "Backend MQTT · telemetry thực",
        "Backend status + subscriber chỉ đọc · HiveMQ Cloud/TLS · thông tin xác thực đã loại bỏ",
        mqtt_lines,
        EVIDENCE_DIR / "backend-mqtt-log.png",
    )

    connection = sqlite3.connect(f"file:{DATABASE}?mode=ro", uri=True)
    try:
        count = connection.execute("SELECT COUNT(*) FROM sensor_readings").fetchone()[0]
        rows = connection.execute(
            """
            SELECT datetime(received_at_ms / 1000, 'unixepoch', 'localtime'),
                   printf('%.1f', temperature_c), printf('%.1f', humidity_pct),
                   light_raw, received_at_ms
            FROM sensor_readings
            ORDER BY received_at_ms DESC, id DESC
            LIMIT 8
            """
        ).fetchall()
    finally:
        connection.close()

    sqlite_lines = [
        "sqlite> SELECT received_local, temperatureC, humidityPct, lightRaw, receivedAtMs",
        "   ...> FROM sensor_readings ORDER BY receivedAtMs DESC LIMIT 8;",
        "received_local       temp_C  humidity_%  light_ADC  receivedAtMs",
        "-------------------  ------  ----------  ---------  -------------",
    ]
    sqlite_lines.extend(
        f"{row[0]}  {row[1]:>6}  {row[2]:>10}  {row[3]:>9}  {row[4]}"
        for row in rows
    )
    terminal_image(
        "SQLite · sensor_readings",
        f"Dữ liệu thật · {count:,} bản ghi tại thời điểm chụp · truy vấn read-only",
        sqlite_lines,
        EVIDENCE_DIR / "sqlite-telemetry.png",
    )

    with urllib.request.urlopen(API_URL, timeout=5) as response:
        latest = json.load(response)
    relevant = {
        "temperatureC": latest["temperatureC"],
        "humidityPct": latest["humidityPct"],
        "lightRaw": latest["lightRaw"],
        "dhtValid": latest["dhtValid"],
        "uptimeMs": latest["uptimeMs"],
        "receivedAtMs": latest["receivedAtMs"],
    }
    api_lines = [
        "GET /api/telemetry/latest    HTTP/1.1 200 OK",
        "Content-Type: application/json; charset=utf-8",
        "",
        *json.dumps(relevant, ensure_ascii=False, indent=2).splitlines(),
    ]
    terminal_image(
        "REST API · telemetry/latest",
        "Phản hồi thật từ Backend local · chỉ hiển thị contract thuộc phạm vi BTL",
        api_lines,
        EVIDENCE_DIR / "telemetry-api-response.png",
    )


def main() -> None:
    ensure_directories()
    prepare_hardware_images()
    prepare_dashboard_images()
    prepare_evidence_images()


if __name__ == "__main__":
    main()
