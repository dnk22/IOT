#include "display/VietnameseOledRenderer.h"

#include <Arduino.h>

namespace {

// Minimal 5x8 glyph set used by the Vietnamese dashboard. Each byte is one
// horizontal row; bit 4 is the left-most pixel.
const std::uint8_t GLYPH_A_ACUTE[] PROGMEM = {
    0b00010, 0b00100, 0b01110, 0b10001,
    0b11111, 0b10001, 0b10001, 0b00000};  // Á, U+00C1
const std::uint8_t GLYPH_A_LOWER_ACUTE[] PROGMEM = {
    0b00010, 0b00100, 0b01110, 0b00001,
    0b01111, 0b10001, 0b01111, 0b00000};  // á, U+00E1
const std::uint8_t GLYPH_O_LOWER_GRAVE[] PROGMEM = {
    0b01000, 0b00100, 0b01110, 0b10001,
    0b10001, 0b10001, 0b01110, 0b00000};  // ò, U+00F2
const std::uint8_t GLYPH_D_STROKE[] PROGMEM = {
    0b11110, 0b01001, 0b01001, 0b11101,
    0b01001, 0b01001, 0b11110, 0b00000};  // Đ, U+0110
const std::uint8_t GLYPH_D_LOWER_STROKE[] PROGMEM = {
    0b00010, 0b00111, 0b00010, 0b01110,
    0b10010, 0b10010, 0b01111, 0b00000};  // đ, U+0111
const std::uint8_t GLYPH_A_LOWER_DOT[] PROGMEM = {
    0b00000, 0b01110, 0b00001, 0b01111,
    0b10001, 0b01111, 0b00100, 0b00000};  // ạ, U+1EA1
const std::uint8_t GLYPH_A_BREVE_ACUTE[] PROGMEM = {
    0b00010, 0b01110, 0b01110, 0b10001,
    0b11111, 0b10001, 0b10001, 0b00000};  // Ắ, U+1EAE
const std::uint8_t GLYPH_A_CIRCUMFLEX_DOT[] PROGMEM = {
    0b00100, 0b01010, 0b10001, 0b11111,
    0b10001, 0b10001, 0b00100, 0b00000};  // Ậ, U+1EAC
const std::uint8_t GLYPH_A_LOWER_CIRCUMFLEX_HOOK[] PROGMEM = {
    0b01010, 0b00101, 0b01110, 0b00001,
    0b01111, 0b10001, 0b01111, 0b00000};  // ẩ, U+1EA9
const std::uint8_t GLYPH_E_LOWER_CIRCUMFLEX_DOT[] PROGMEM = {
    0b01010, 0b01110, 0b10001, 0b11111,
    0b10000, 0b01110, 0b00100, 0b00000};  // ệ, U+1EC7
const std::uint8_t GLYPH_O_LOWER_CIRCUMFLEX_DOT[] PROGMEM = {
    0b01010, 0b01110, 0b10001, 0b10001,
    0b10001, 0b01110, 0b00100, 0b00000};  // ộ, U+1ED9
const std::uint8_t GLYPH_DEGREE[] PROGMEM = {
    0b00110, 0b01001, 0b01001, 0b00110,
    0b00000, 0b00000, 0b00000, 0b00000};  // °, U+00B0

}  // namespace

VietnameseOledRenderer::VietnameseOledRenderer(Adafruit_SSD1306& display)
    : display_(display) {
}

void VietnameseOledRenderer::drawText(std::int16_t x, std::int16_t y,
                                      const char* utf8Text) {
  if (utf8Text == nullptr) return;

  const char* cursor = utf8Text;
  while (*cursor != '\0') {
    const std::uint32_t codePoint = nextCodePoint(cursor);
    drawCodePoint(x, y, codePoint);
    x += GLYPH_ADVANCE;
  }
}

void VietnameseOledRenderer::drawRightAligned(std::int16_t rightX,
                                              std::int16_t y,
                                              const char* utf8Text) {
  drawText(rightX - textWidth(utf8Text) + 1, y, utf8Text);
}

std::int16_t VietnameseOledRenderer::textWidth(const char* utf8Text) const {
  if (utf8Text == nullptr) return 0;

  std::int16_t width = 0;
  const char* cursor = utf8Text;
  while (*cursor != '\0') {
    nextCodePoint(cursor);
    width += GLYPH_ADVANCE;
  }
  return width;
}

std::uint32_t VietnameseOledRenderer::nextCodePoint(const char*& cursor) {
  const std::uint8_t first = static_cast<std::uint8_t>(*cursor++);
  if ((first & 0x80U) == 0) return first;

  if ((first & 0xE0U) == 0xC0U && *cursor != '\0') {
    const std::uint8_t second = static_cast<std::uint8_t>(*cursor++);
    return ((first & 0x1FU) << 6U) | (second & 0x3FU);
  }

  if ((first & 0xF0U) == 0xE0U && cursor[0] != '\0' &&
      cursor[1] != '\0') {
    const std::uint8_t second = static_cast<std::uint8_t>(*cursor++);
    const std::uint8_t third = static_cast<std::uint8_t>(*cursor++);
    return ((first & 0x0FU) << 12U) | ((second & 0x3FU) << 6U) |
           (third & 0x3FU);
  }

  return '?';
}

const std::uint8_t* VietnameseOledRenderer::customGlyph(
    std::uint32_t codePoint) {
  switch (codePoint) {
    case 0x00B0: return GLYPH_DEGREE;
    case 0x00C1: return GLYPH_A_ACUTE;
    case 0x00E1: return GLYPH_A_LOWER_ACUTE;
    case 0x00F2: return GLYPH_O_LOWER_GRAVE;
    case 0x0110: return GLYPH_D_STROKE;
    case 0x0111: return GLYPH_D_LOWER_STROKE;
    case 0x1EA1: return GLYPH_A_LOWER_DOT;
    case 0x1EA9: return GLYPH_A_LOWER_CIRCUMFLEX_HOOK;
    case 0x1EAC: return GLYPH_A_CIRCUMFLEX_DOT;
    case 0x1EAE: return GLYPH_A_BREVE_ACUTE;
    case 0x1EC7: return GLYPH_E_LOWER_CIRCUMFLEX_DOT;
    case 0x1ED9: return GLYPH_O_LOWER_CIRCUMFLEX_DOT;
    default: return nullptr;
  }
}

void VietnameseOledRenderer::drawCodePoint(std::int16_t x, std::int16_t y,
                                           std::uint32_t codePoint) {
  const std::uint8_t* glyph = customGlyph(codePoint);
  if (glyph == nullptr) {
    const char printable = codePoint >= 0x20 && codePoint <= 0x7E
        ? static_cast<char>(codePoint)
        : '?';
    display_.drawChar(x, y, printable, SSD1306_WHITE, SSD1306_BLACK, 1);
    return;
  }

  for (std::uint8_t row = 0; row < 8; ++row) {
    const std::uint8_t pixels = pgm_read_byte(glyph + row);
    for (std::uint8_t column = 0; column < 5; ++column) {
      if ((pixels & (1U << (4U - column))) != 0) {
        display_.drawPixel(x + column, y + row, SSD1306_WHITE);
      }
    }
  }
}
