#!/usr/bin/env python3
"""
Generate extension icons from scratch
Creates simple placeholder icons in 16x16, 48x48, and 128x128 sizes
"""

from PIL import Image, ImageDraw

def create_icon(size):
    """Create a simple icon with pastel background and geometric shapes"""
    # Create image with pastel green background
    img = Image.new('RGB', (size, size), color='#A8E6CF')
    draw = ImageDraw.Draw(img)
    
    # Calculate proportional sizes
    margin = size // 8
    circle_radius = size // 6
    
    # Draw three colored circles (representing pastel colors)
    colors = ['#FFB3BA', '#FFFACD', '#BAFFC9']
    positions = [
        (size * 0.35, size * 0.4),   # Top left
        (size * 0.65, size * 0.4),   # Top right
        (size * 0.5, size * 0.65),   # Bottom center
    ]
    
    for color, (x, y) in zip(colors, positions):
        left = int(x - circle_radius)
        top = int(y - circle_radius)
        right = int(x + circle_radius)
        bottom = int(y + circle_radius)
        draw.ellipse([left, top, right, bottom], fill=color, outline='white', width=max(1, size//64))
    
    # Draw a simple "magic wand" line in the top right
    wand_start = (size * 0.7, size * 0.3)
    wand_end = (size * 0.85, size * 0.15)
    draw.line([wand_start, wand_end], fill='white', width=max(2, size//32))
    
    # Draw sparkles
    sparkle_pos = [(size * 0.87, size * 0.13), (size * 0.72, size * 0.28)]
    for x, y in sparkle_pos:
        r = max(1, size // 64)
        draw.ellipse([x-r, y-r, x+r, y+r], fill='white')
    
    return img

def main():
    """Generate icons in all required sizes"""
    sizes = [16, 48, 128]
    
    for size in sizes:
        img = create_icon(size)
        filename = f'icons/icon{size}.png'
        img.save(filename, 'PNG')
        print(f'✓ Created {filename}')
    
    print('\n✨ All icons generated successfully!')

if __name__ == '__main__':
    main()
