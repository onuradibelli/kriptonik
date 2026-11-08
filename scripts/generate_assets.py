import os
from PIL import Image, ImageDraw, ImageFont

public_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public')

FONT_BOLD = '/System/Library/Fonts/Supplemental/Arial Bold.ttf'
FONT_BLACK = '/System/Library/Fonts/Supplemental/Arial Black.ttf'
FONT_REG = '/System/Library/Fonts/Supplemental/Arial.ttf'

def font(path, size):
    return ImageFont.truetype(path, size)

def draw_diamond(draw, cx, cy, radius, fill=None, outline=None, width=1):
    points = [
        (cx, cy - radius),
        (cx + radius, cy),
        (cx, cy + radius),
        (cx - radius, cy)
    ]
    if fill:
        draw.polygon(points, fill=fill)
    if outline:
        draw.polygon(points, outline=outline, width=width)

def create_app_icon(size, is_maskable=False):
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Background rounded rect
    corner_radius = 0 if is_maskable else int(size * 0.22)
    bg_color = (11, 14, 20, 255)
    border_color = (34, 41, 56, 255)

    draw.rounded_rectangle([0, 0, size - 1, size - 1], radius=corner_radius, fill=bg_color, outline=border_color, width=max(1, int(size * 0.015)))

    cx, cy = size // 2, size // 2
    r_outer = int(size * 0.30)
    r_inner = int(size * 0.18)
    r_center = int(size * 0.06)

    # Outer diamond
    draw_diamond(draw, cx, cy, r_outer, outline=(41, 98, 255, 255), width=max(2, int(size * 0.045)))
    # Inner diamond
    draw_diamond(draw, cx, cy, r_inner, fill=(0, 192, 135, 255))
    # Center circle
    draw.ellipse([cx - r_center, cy - r_center, cx + r_center, cx + r_center], fill=(11, 14, 20, 255))

    return img

# Generate App Icons
create_app_icon(180).save(os.path.join(public_dir, 'apple-touch-icon.png'))
create_app_icon(192).save(os.path.join(public_dir, 'icon-192.png'))
create_app_icon(512).save(os.path.join(public_dir, 'icon-512.png'))
create_app_icon(512, is_maskable=True).save(os.path.join(public_dir, 'icon-maskable-512.png'))
create_app_icon(32).save(os.path.join(public_dir, 'favicon-32x32.png'))

# ---------- OG Image (1200x630) ----------
W, H = 1200, 630
og = Image.new('RGBA', (W, H), (11, 14, 20, 255))
og_draw = ImageDraw.Draw(og)

# Background subtle grid
for x in range(0, W, 60):
    og_draw.line([(x, 0), (x, H)], fill=(18, 23, 34, 255), width=1)
for y in range(0, H, 60):
    og_draw.line([(0, y), (W, y)], fill=(18, 23, 34, 255), width=1)

# Live badge (top-left)
badge_font = font(FONT_BOLD, 26)
badge_text = 'CANLI KRİPTO TERMİNALİ'
tw = og_draw.textlength(badge_text, font=badge_font)
bx0, by0, by1 = 80, 78, 130
og_draw.rounded_rectangle([bx0, by0, bx0 + tw + 72, by1], radius=26, fill=(41, 98, 255, 38), outline=(41, 98, 255, 130), width=2)
og_draw.ellipse([bx0 + 22, by0 + 19, bx0 + 40, by0 + 37], fill=(0, 230, 153, 255))
og_draw.text((bx0 + 56, by0 + 13), badge_text, font=badge_font, fill=(214, 226, 255, 255))

# Wordmark
og_draw.text((80, 215), 'KRİPTONİK', font=font(FONT_BLACK, 96), fill=(255, 255, 255, 255))

# Tagline
og_draw.text((84, 350), 'Sıfır Gürültü, Maksimum Sinyal', font=font(FONT_REG, 40), fill=(148, 163, 190, 255))

# Feature chips (bottom)
chip_font = font(FONT_BOLD, 25)
chips = ['Likidasyon Isı Haritası', 'Fonlama Oranları', 'Spot ETF Akışları']
cx0 = 80
cy0 = 480
for chip in chips:
    cw = og_draw.textlength(chip, font=chip_font)
    og_draw.rounded_rectangle([cx0, cy0, cx0 + cw + 74, cy0 + 60], radius=30, fill=(22, 28, 41, 255), outline=(41, 56, 80, 255), width=2)
    og_draw.ellipse([cx0 + 24, cy0 + 23, cx0 + 38, cy0 + 37], fill=(0, 192, 135, 255))
    og_draw.text((cx0 + 52, cy0 + 13), chip, font=chip_font, fill=(226, 234, 250, 255))
    cx0 += cw + 74 + 22

# Brand icon (right side)
cx, cy = 985, 315
draw_diamond(og_draw, cx, cy, 165, outline=(41, 98, 255, 255), width=15)
draw_diamond(og_draw, cx, cy, 100, fill=(0, 192, 135, 255))
og_draw.ellipse([cx - 38, cy - 38, cx + 38, cy + 38], fill=(11, 14, 20, 255))

# Border
og_draw.rectangle([0, 0, W - 1, H - 1], outline=(34, 41, 56, 255), width=4)

og.convert('RGB').save(os.path.join(public_dir, 'og-image.png'), quality=95)
print("Assets generated successfully!")
