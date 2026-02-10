/**
 * DevOps Beautifier - Shared Utilities
 * Color conversion functions and pastelize algorithm
 */

// Color Palettes (Design Trends 2024-2025)
const COLOR_PALETTES = {
  'soft-pastel': {
    name: 'Soft Pastel',
    description: 'Doux et apaisant',
    lightness: 85,
    saturation: 60
  },
  'vibrant-pastel': {
    name: 'Vibrant Pastel',
    description: 'Énergique et moderne',
    lightness: 75,
    saturation: 75
  },
  'muted-earth': {
    name: 'Muted Earth',
    description: 'Naturel et professionnel',
    lightness: 70,
    saturation: 40
  }
};

// Constants
const PASTELIZE_LIGHTNESS = 85;  // Target lightness for pastel colors (%)
const PASTELIZE_SATURATION = 60; // Target saturation for pastel colors (%)
const HEX_COLOR_REGEX = /^#[0-9A-F]{6}$/i;

/**
 * Validate if a string is a valid hex color
 * @param {string} color - Color to validate (e.g., "#FF0000")
 * @returns {boolean} True if valid hex color
 */
function isValidHexColor(color) {
  return HEX_COLOR_REGEX.test(color);
}

/**
 * Convert RGB string to Hex
 * @param {string} rgb - RGB string (e.g., "rgb(255, 0, 0)")
 * @returns {string|null} Hex color (e.g., "#FF0000") or null if invalid
 */
function rgbToHex(rgb) {
  const match = rgb.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*[\d.]+)?\)$/);
  if (!match) return null;
  
  const r = parseInt(match[1]).toString(16).padStart(2, '0');
  const g = parseInt(match[2]).toString(16).padStart(2, '0');
  const b = parseInt(match[3]).toString(16).padStart(2, '0');
  
  return `#${r}${g}${b}`.toUpperCase();
}

/**
 * Convert Hex to RGB values
 * @param {string} hex - Hex color (e.g., "#FF0000")
 * @returns {object|null} {r, g, b} values (0-255) or null if invalid
 */
function hexToRgb(hex) {
  if (!isValidHexColor(hex)) return null;
  
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  
  return { r, g, b };
}

/**
 * Convert RGB to HSL
 * @param {number} r - Red (0-255)
 * @param {number} g - Green (0-255)
 * @param {number} b - Blue (0-255)
 * @returns {object} {h, s, l} values (h: 0-360, s/l: 0-100)
 */
function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const diff = max - min;
  
  let h = 0;
  let s = 0;
  let l = (max + min) / 2;
  
  if (diff !== 0) {
    s = l > 0.5 ? diff / (2 - max - min) : diff / (max + min);
    
    switch (max) {
      case r:
        h = ((g - b) / diff + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / diff + 2) / 6;
        break;
      case b:
        h = ((r - g) / diff + 4) / 6;
        break;
    }
  }
  
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100)
  };
}

/**
 * Convert HSL to RGB
 * @param {number} h - Hue (0-360)
 * @param {number} s - Saturation (0-100)
 * @param {number} l - Lightness (0-100)
 * @returns {object} {r, g, b} values (0-255)
 */
function hslToRgb(h, s, l) {
  h /= 360;
  s /= 100;
  l /= 100;
  
  let r, g, b;
  
  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };
    
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }
  
  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255)
  };
}

/**
 * Convert RGB to Hex
 * @param {number} r - Red (0-255)
 * @param {number} g - Green (0-255)
 * @param {number} b - Blue (0-255)
 * @returns {string} Hex color (e.g., "#FF0000")
 */
function rgbToHexString(r, g, b) {
  const rHex = r.toString(16).padStart(2, '0');
  const gHex = g.toString(16).padStart(2, '0');
  const bHex = b.toString(16).padStart(2, '0');
  
  return `#${rHex}${gHex}${bHex}`.toUpperCase();
}

/**
 * Convert Hex to HSL
 * @param {string} hex - Hex color (e.g., "#FF0000")
 * @returns {object|null} {h, s, l} values or null if invalid
 */
function hexToHsl(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  
  return rgbToHsl(rgb.r, rgb.g, rgb.b);
}

/**
 * Convert HSL to Hex
 * @param {number} h - Hue (0-360)
 * @param {number} s - Saturation (0-100)
 * @param {number} l - Lightness (0-100)
 * @returns {string} Hex color (e.g., "#FF0000")
 */
function hslToHex(h, s, l) {
  const rgb = hslToRgb(h, s, l);
  return rgbToHexString(rgb.r, rgb.g, rgb.b);
}

/**
 * Pastelize a color (make it pastel by adjusting HSL)
 * Preserves hue, increases lightness, reduces saturation
 * @param {string} hexColor - Original hex color (e.g., "#FF0000")
 * @param {string} paletteId - Palette ID (e.g., 'soft-pastel', 'vibrant-pastel', 'muted-earth')
 * @returns {string|null} Pastel hex color (e.g., "#FFB3BA") or null if invalid
 */
function pastelizeColor(hexColor, paletteId = 'soft-pastel') {
  if (!isValidHexColor(hexColor)) {
    console.error('[DevOps Beautifier] Invalid hex color:', hexColor);
    return null;
  }
  
  const hsl = hexToHsl(hexColor);
  if (!hsl) return null;
  
  // Get palette settings
  const palette = COLOR_PALETTES[paletteId] || COLOR_PALETTES['soft-pastel'];
  
  // Preserve hue, set target lightness and saturation for pastel effect
  const pastelHsl = {
    h: hsl.h,  // Keep original hue
    s: palette.saturation,  // Palette saturation
    l: palette.lightness    // Palette lightness
  };
  
  return hslToHex(pastelHsl.h, pastelHsl.s, pastelHsl.l);
}

/**
 * Pastelize all colors in a mapping
 * @param {object} colorMapping - Object with hex colors as keys (e.g., {"#FF0000": "..."})
 * @returns {object} New mapping with pastelized values
 */
function pastelizeAllColors(colorMapping) {
  const pastelMapping = {};
  
  for (const [originalColor, _] of Object.entries(colorMapping)) {
    const pastelColor = pastelizeColor(originalColor);
    if (pastelColor) {
      pastelMapping[originalColor] = pastelColor;
    } else {
      // Keep original if pastelize fails
      pastelMapping[originalColor] = originalColor;
    }
  }
  
  return pastelMapping;
}
