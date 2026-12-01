from __future__ import annotations

import shutil
from pathlib import Path

from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_AUTO_SHAPE_TYPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt


ROOT = Path(__file__).resolve().parents[2]
REPORT_DIR = ROOT / "Bài tập lớn"
PRESENTATION = REPORT_DIR / "Slide thuyet trinh IOT nhom 1.pptx"
OUTPUT = REPORT_DIR / "Slide thuyet trinh IOT nhom 1.updated.pptx"
ASSETS = REPORT_DIR / "assets"
PREFIX = "REPORT_ASSET_"

WHITE = RGBColor(255, 255, 255)
DARK = RGBColor(10, 29, 48)
TEAL = RGBColor(13, 148, 136)
MUTED = RGBColor(71, 85, 105)


def tag(shape, name: str):
    shape.name = f"{PREFIX}{name}"
    return shape


def remove_generated_shapes(slide) -> None:
    for shape in list(slide.shapes):
        if shape.name.startswith(PREFIX):
            shape.element.getparent().remove(shape.element)


def add_panel(slide, left, top, width, height, name: str, color=WHITE):
    panel = slide.shapes.add_shape(
        MSO_AUTO_SHAPE_TYPE.RECTANGLE,
        Inches(left),
        Inches(top),
        Inches(width),
        Inches(height),
    )
    panel.fill.solid()
    panel.fill.fore_color.rgb = color
    panel.line.fill.background()
    return tag(panel, name)


def add_picture_contain(
    slide,
    path: Path,
    left: float,
    top: float,
    width: float,
    height: float,
    name: str,
    background=WHITE,
):
    add_panel(slide, left, top, width, height, f"{name}_background", background)
    with Image.open(path) as image:
        image_ratio = image.width / image.height
    frame_ratio = width / height
    if image_ratio >= frame_ratio:
        picture_width = width
        picture_height = width / image_ratio
        picture_left = left
        picture_top = top + (height - picture_height) / 2
    else:
        picture_height = height
        picture_width = height * image_ratio
        picture_left = left + (width - picture_width) / 2
        picture_top = top
    picture = slide.shapes.add_picture(
        str(path),
        Inches(picture_left),
        Inches(picture_top),
        Inches(picture_width),
        Inches(picture_height),
    )
    return tag(picture, name)


def add_text(
    slide,
    text: str,
    left: float,
    top: float,
    width: float,
    height: float,
    name: str,
    font_size: float = 10,
    color=MUTED,
    bold: bool = False,
    align=PP_ALIGN.CENTER,
    vertical=MSO_ANCHOR.MIDDLE,
):
    box = slide.shapes.add_textbox(
        Inches(left), Inches(top), Inches(width), Inches(height)
    )
    tag(box, name)
    box.text_frame.clear()
    box.text_frame.margin_left = 0
    box.text_frame.margin_right = 0
    box.text_frame.margin_top = 0
    box.text_frame.margin_bottom = 0
    box.text_frame.vertical_anchor = vertical
    paragraph = box.text_frame.paragraphs[0]
    paragraph.text = text
    paragraph.alignment = align
    paragraph.font.name = "Arial"
    paragraph.font.size = Pt(font_size)
    paragraph.font.bold = bold
    paragraph.font.color.rgb = color
    return box


def update_iot_levels(slide) -> None:
    for shape in slide.shapes:
        if not getattr(shape, "has_text_frame", False):
            continue
        if shape.text.strip() == "Level 2":
            shape.text_frame.clear()
            paragraph = shape.text_frame.paragraphs[0]
            paragraph.text = "Đối chiếu 6 IoT Levels"
            paragraph.font.name = "Arial"
            paragraph.font.size = Pt(22)
            paragraph.font.bold = True
            paragraph.font.color.rgb = WHITE
            shape.top = Inches(1.88)
            shape.height = Inches(0.38)
        elif shape.text.startswith("Một node IoT duy nhất"):
            shape.text_frame.clear()
            shape.top = Inches(2.38)
            shape.height = Inches(2.30)
            shape.text_frame.word_wrap = True
            levels = [
                ("L1  · Xử lý cục bộ", False),
                ("L2  · 1 node + cloud  ← HỆ THỐNG", True),
                ("L3  · 1 node, cloud xử lý chính", False),
                ("L4  · Nhiều node", False),
                ("L5  · Các node qua gateway", False),
                ("L6  · Quy mô lớn, phân tích tập trung", False),
            ]
            for index, (label, selected) in enumerate(levels):
                paragraph = (
                    shape.text_frame.paragraphs[0]
                    if index == 0
                    else shape.text_frame.add_paragraph()
                )
                paragraph.text = label
                paragraph.font.name = "Arial"
                paragraph.font.size = Pt(10.5)
                paragraph.font.bold = selected
                paragraph.font.color.rgb = (
                    RGBColor(94, 234, 212) if selected else WHITE
                )
                paragraph.space_after = Pt(5)


def build_presentation() -> None:
    presentation = Presentation(PRESENTATION)
    for slide in presentation.slides:
        remove_generated_shapes(slide)

    hardware = ASSETS / "hardware"
    diagrams = ASSETS / "diagrams"
    dashboard = ASSETS / "dashboard"
    evidence = ASSETS / "evidence"

    # Slide 1: replace the unused cover frame with the real hardware model.
    add_picture_contain(
        presentation.slides[0],
        hardware / "hardware-overview.png",
        6.25,
        1.30,
        3.30,
        2.48,
        "slide01_hardware",
        DARK,
    )

    # Slide 5: source-confirmed architecture diagram.
    add_picture_contain(
        presentation.slides[4],
        diagrams / "architecture.png",
        0.72,
        1.28,
        5.06,
        3.84,
        "slide05_architecture",
    )

    # Slide 7: replace dense editable placeholders with readable PlantUML views.
    add_picture_contain(
        presentation.slides[6],
        diagrams / "domain-model.png",
        0.52,
        1.68,
        4.28,
        3.34,
        "slide07_domain",
    )
    add_picture_contain(
        presentation.slides[6],
        diagrams / "information-model.png",
        5.20,
        1.68,
        4.28,
        3.34,
        "slide07_information",
    )

    # Slide 8: keep the selected Level 2, while explicitly comparing all 6 levels.
    update_iot_levels(presentation.slides[7])

    # Slide 10: wiring plus two real photographs without changing the hardware facts.
    slide = presentation.slides[9]
    add_panel(slide, 5.22, 1.24, 4.36, 3.86, "slide10_area")
    add_picture_contain(
        slide,
        diagrams / "hardware-wiring.png",
        5.25,
        1.28,
        2.35,
        3.58,
        "slide10_wiring",
    )
    add_picture_contain(
        slide,
        hardware / "hardware-overview.png",
        7.74,
        1.36,
        1.72,
        0.97,
        "slide10_hardware",
        DARK,
    )
    add_text(slide, "Mô hình thực tế", 7.74, 2.34, 1.72, 0.22, "slide10_hardware_caption")
    add_picture_contain(
        slide,
        hardware / "oled-display.png",
        7.74,
        2.62,
        1.72,
        1.29,
        "slide10_oled",
        DARK,
    )
    add_text(slide, "OLED tại thiết bị", 7.74, 3.94, 1.72, 0.22, "slide10_oled_caption")

    # Slide 11: real application view, controls hidden using the existing UI toggle.
    add_picture_contain(
        presentation.slides[10],
        dashboard / "dashboard-overview.png",
        5.53,
        1.33,
        3.99,
        2.92,
        "slide11_dashboard",
        DARK,
    )

    # Slide 12: preserve the video area and clearly mark it for the user to fill later.
    slide = presentation.slides[11]
    add_text(
        slide,
        "VIDEO DEMO\nSẼ BỔ SUNG SAU",
        0.75,
        2.18,
        4.80,
        0.95,
        "slide12_video_placeholder",
        font_size=18,
        color=DARK,
        bold=True,
    )
    add_picture_contain(slide, hardware / "hardware-overview.png", 6.12, 1.33, 1.84, 1.07, "slide12_hardware", DARK)
    add_picture_contain(slide, hardware / "ldr-sensor.png", 6.12, 2.58, 1.84, 1.07, "slide12_ldr", DARK)
    add_picture_contain(slide, dashboard / "light-chart.png", 6.12, 3.83, 1.84, 1.07, "slide12_light_chart", DARK)

    # Slide 13: chart evidence captured from the running application.
    add_picture_contain(
        presentation.slides[12],
        dashboard / "sensor-temperature-humidity-charts.png",
        0.48,
        1.33,
        4.39,
        2.62,
        "slide13_temperature_humidity",
        DARK,
    )
    add_picture_contain(
        presentation.slides[12],
        dashboard / "light-chart.png",
        5.08,
        1.33,
        4.44,
        2.95,
        "slide13_light",
        DARK,
    )

    # Slide 14: complete dashboard overview with device status, cards and charts.
    add_picture_contain(
        presentation.slides[13],
        dashboard / "dashboard-overview.png",
        0.68,
        1.28,
        3.94,
        3.49,
        "slide14_dashboard",
        DARK,
    )

    # Slide 15: three independent evidence panels from MQTT, SQLite and REST.
    slide = presentation.slides[14]
    add_panel(slide, 0.45, 2.54, 9.10, 2.53, "slide15_evidence_area")
    panels = [
        (evidence / "backend-mqtt-log.png", 0.50, "MQTT/TLS · telemetry ~2 giây", "mqtt"),
        (evidence / "sqlite-telemetry.png", 3.55, "SQLite · dữ liệu đã lưu", "sqlite"),
        (evidence / "telemetry-api-response.png", 6.60, "REST API · latest telemetry", "api"),
    ]
    for path, left, caption, suffix in panels:
        add_picture_contain(slide, path, left, 2.64, 2.90, 1.62, f"slide15_{suffix}", DARK)
        add_text(slide, caption, left, 4.34, 2.90, 0.26, f"slide15_{suffix}_caption", font_size=9.5, color=DARK, bold=True)

    presentation.save(OUTPUT)
    shutil.move(OUTPUT, PRESENTATION)


if __name__ == "__main__":
    build_presentation()
