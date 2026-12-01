#pragma once

#include <Adafruit_SSD1306.h>
#include <cstdint>

class VietnameseOledRenderer {
 public:
  explicit VietnameseOledRenderer(Adafruit_SSD1306& display);

  void drawText(std::int16_t x, std::int16_t y, const char* utf8Text);
  void drawRightAligned(std::int16_t rightX, std::int16_t y,
                        const char* utf8Text);
  std::int16_t textWidth(const char* utf8Text) const;

 private:
  static constexpr std::int16_t GLYPH_ADVANCE = 6;

  static std::uint32_t nextCodePoint(const char*& cursor);
  static const std::uint8_t* customGlyph(std::uint32_t codePoint);
  void drawCodePoint(std::int16_t x, std::int16_t y,
                     std::uint32_t codePoint);

  Adafruit_SSD1306& display_;
};
