"""Generate a print-ready 2:1 (8ft x 4ft ratio, 3200x1600) outdoor flex banner PNG
for Audambar Plotting Project with a real scannable QR code linking to the 3D Explorer website.

Usage:
    .venv/bin/python scripts/generate_flex_board.py \
        --url https://audambar-explorer-api.onrender.com \
        --phone "+91 98503 35848" \
        --output assets/audambar_flex_board.png
"""

from __future__ import annotations

import argparse
from pathlib import Path

import qrcode
from PIL import Image, ImageDraw, ImageFont

W, H = 3200, 1600

FONT_DIR = Path("/System/Library/Fonts/Supplemental")


def load_font(candidates: list[str], size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for name in candidates:
        path = FONT_DIR / name
        if path.exists():
            return ImageFont.truetype(str(path), size=size)
    return ImageFont.load_default()


def draw_gradient_bg(img: Image.Image) -> None:
    """Smooth midnight-navy to deep royal-blue gradient with subtle warm glow."""
    px = img.load()
    for y in range(H):
        t = y / H
        r = int(8 + 14 * (1 - abs(t - 0.35) * 1.4))
        g = int(17 + 22 * (1 - abs(t - 0.35) * 1.2))
        b = int(34 + 34 * (1 - abs(t - 0.35) * 1.1))
        r = max(5, min(255, r))
        g = max(12, min(255, g))
        b = max(24, min(255, b))
        for x in range(W):
            px[x, y] = (r, g, b, 255)


def draw_radial_glow(
    base: Image.Image, cx: int, cy: int, radius: int, color: tuple[int, int, int], max_alpha: int
) -> None:
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    steps = 36
    for i in range(steps, 0, -1):
        frac = i / steps
        rad = int(radius * frac)
        alpha = int(max_alpha * ((1 - frac) ** 2.1))
        if alpha <= 0:
            continue
        d.ellipse((cx - rad, cy - rad, cx + rad, cy + rad), fill=(*color, alpha))
    base.alpha_composite(overlay)


def draw_audambar_crest(draw: ImageDraw.ImageDraw, cx: int, cy: int, scale: float, gold: tuple) -> None:
    """Draw stylized Audambar arch + sacred tree emblem."""
    r = int(58 * scale)
    lw = max(3, int(6 * scale))
    # Arch frame
    draw.arc((cx - r, cy - r, cx + r, cy + r), start=180, end=360, fill=gold, width=lw)
    draw.line((cx - r, cy, cx - r, cy + int(56 * scale)), fill=gold, width=lw)
    draw.line((cx + r, cy, cx + r, cy + int(56 * scale)), fill=gold, width=lw)
    draw.line(
        (cx - r - int(10 * scale), cy + int(56 * scale), cx + r + int(10 * scale), cy + int(56 * scale)),
        fill=gold,
        width=lw,
    )
    # Tree trunk & branches
    base_y = cy + int(52 * scale)
    draw.line((cx, base_y, cx, cy - int(22 * scale)), fill=gold, width=max(3, int(7 * scale)))
    draw.line((cx, cy + int(22 * scale), cx - int(32 * scale), cy - int(4 * scale)), fill=gold, width=lw)
    draw.line((cx, cy + int(18 * scale), cx + int(32 * scale), cy - int(6 * scale)), fill=gold, width=lw)
    draw.line((cx, cy - int(2 * scale), cx - int(22 * scale), cy - int(32 * scale)), fill=gold, width=max(2, lw - 1))
    draw.line((cx, cy - int(4 * scale), cx + int(22 * scale), cy - int(34 * scale)), fill=gold, width=max(2, lw - 1))
    # Foliage dots
    leaves = [
        (0, -40, 10),
        (-24, -32, 9),
        (24, -34, 9),
        (-34, -4, 8),
        (34, -6, 8),
        (-16, -14, 6),
        (16, -16, 6),
    ]
    for lx, ly, lr in leaves:
        rad = int(lr * scale)
        px, py = cx + int(lx * scale), cy + int(ly * scale)
        draw.ellipse((px - rad, py - rad, px + rad, py + rad), fill=(249, 219, 142, 255))


def draw_qr_card(
    img: Image.Image,
    url: str,
    x0: int,
    y0: int,
    x1: int,
    y1: int,
    gold: tuple,
    gold_light: tuple,
    cream: tuple,
) -> None:
    """Right-hand showcase card with big scannable high-EC QR code."""
    draw = ImageDraw.Draw(img)
    card_bg = (12, 22, 44, 255)
    draw.rounded_rectangle((x0, y0, x1, y1), radius=34, fill=card_bg, outline=gold, width=5)

    f_badge = load_font(["Arial Bold.ttf"], 28)
    f_title = load_font(["Arial Black.ttf", "Arial Bold.ttf"], 48)
    f_sub = load_font(["Arial Bold.ttf"], 29)
    f_url = load_font(["Arial Bold.ttf"], 28)

    cx = (x0 + x1) // 2

    # Top pill inside card (solid rich gold-tinted dark navy for crisp contrast)
    pill_w, pill_h = 460, 56
    draw.rounded_rectangle(
        (cx - pill_w // 2, y0 + 42, cx + pill_w // 2, y0 + 42 + pill_h),
        radius=28,
        fill=(48, 38, 20, 255),
        outline=gold,
        width=2,
    )
    draw.text((cx, y0 + 70), "INTERACTIVE 3D EXPLORER", font=f_badge, fill=gold_light, anchor="mm")

    # QR code generation (high error correction H so outdoor weathering still scans)
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=14,
        border=3,
    )
    qr.add_data(url)
    qr.make(fit=True)
    qr_img = qr.make_image(fill_color="#0a1324", back_color="#ffffff").convert("RGBA")

    qr_box_size = 640
    qr_img = qr_img.resize((qr_box_size, qr_box_size), Image.Resampling.NEAREST)

    # White rounded holder behind QR for crisp contrast
    qx0 = cx - (qr_box_size // 2) - 24
    qy0 = y0 + 142
    qx1 = cx + (qr_box_size // 2) + 24
    qy1 = qy0 + qr_box_size + 48
    draw.rounded_rectangle((qx0, qy0, qx1, qy1), radius=28, fill=(255, 255, 255, 255))
    img.alpha_composite(qr_img, (cx - qr_box_size // 2, qy0 + 24))

    # CTA text under QR
    draw.text((cx, qy1 + 66), "SCAN TO EXPLORE IN 3D", font=f_title, fill=gold_light, anchor="mm")
    draw.text(
        (cx, qy1 + 124),
        "Live Sold / Available Plots  •  Virtual Site Tour",
        font=f_sub,
        fill=cream,
        anchor="mm",
    )

    # Clean URL display
    display_url = url.replace("https://", "").replace("http://", "").rstrip("/")
    draw.rounded_rectangle(
        (x0 + 48, qy1 + 172, x1 - 48, qy1 + 236),
        radius=16,
        fill=(22, 36, 66, 255),
        outline=gold,
        width=2,
    )
    draw.text((cx, qy1 + 204), display_url, font=f_url, fill=(195, 224, 255, 255), anchor="mm")


def generate_flex_board(url: str, phone: str, output_path: Path) -> Path:
    output_path.parent.mkdir(parents=True, exist_ok=True)

    gold = (224, 178, 91, 255)
    gold_light = (248, 214, 134, 255)
    cream = (244, 240, 230, 255)
    muted = (176, 194, 220, 255)
    emerald = (52, 211, 153, 255)

    img = Image.new("RGBA", (W, H), (8, 16, 32, 255))
    draw_gradient_bg(img)
    # Atmospheric glows (behind Audambar logo & behind QR card)
    draw_radial_glow(img, 540, 320, 720, (224, 165, 65), 48)
    draw_radial_glow(img, 2580, 680, 780, (195, 145, 58), 44)
    draw_radial_glow(img, 1450, 1280, 820, (36, 94, 142), 40)

    draw = ImageDraw.Draw(img)

    # Double luxury gold border frame
    draw.rectangle((34, 34, W - 34, H - 34), outline=gold, width=6)
    draw.rectangle((54, 54, W - 54, H - 54), outline=(145, 118, 66, 255), width=2)

    # ── LEFT HERO CONTENT COLUMN ──
    lx = 135

    # Brand crest + title
    draw_audambar_crest(draw, lx + 86, 196, scale=1.35, gold=gold_light)

    f_brand = load_font(["Georgia Bold.ttf", "Times New Roman Bold.ttf"], 146)
    f_tag = load_font(["Georgia Italic.ttf", "Arial.ttf"], 42)
    f_eyebrow = load_font(["Arial Bold.ttf"], 30)
    f_headline = load_font(["Arial Black.ttf", "Arial Bold.ttf"], 62)
    f_price_lbl = load_font(["Arial Bold.ttf"], 28)
    f_price = load_font(["Arial Black.ttf", "Arial Bold.ttf"], 60)
    f_amen = load_font(["Arial Bold.ttf"], 34)
    f_dist_lbl = load_font(["Arial Bold.ttf"], 26)
    f_dist = load_font(["Arial Bold.ttf"], 27)

    draw.text((lx + 196, 122), "AUDAMBAR", font=f_brand, fill=gold_light)
    draw.text((lx + 202, 272), "Beyond Land.  A Legacy.", font=f_tag, fill=cream)

    # Location meta strip (solid rich dark bronze-navy for crisp readability)
    draw.rounded_rectangle(
        (lx, 360, lx + 1500, 426),
        radius=33,
        fill=(42, 34, 22, 255),
        outline=gold,
        width=2,
    )
    draw.text(
        (lx + 750, 393),
        "SURVEY NO. 77  •  MAUJE MAAN, TAL. MULSHI, PUNE  •  PLUS CODE: HPCH+98W",
        font=f_eyebrow,
        fill=gold_light,
        anchor="mm",
    )

    # Bold Headline
    draw.text((lx, 476), "PREMIUM PLOTTED DEVELOPMENT", font=f_headline, fill=cream)
    draw.text(
        (lx, 558),
        "84 Well-Planned Plots  |  2 Guntha & Above  |  Ready Infrastructure",
        font=load_font(["Arial Bold.ttf"], 36),
        fill=emerald,
    )

    # Price highlight banner (use Rs. for guaranteed zero-tofu glyph rendering)
    draw.rounded_rectangle(
        (lx, 636, lx + 1110, 778),
        radius=24,
        fill=(16, 30, 56, 255),
        outline=gold,
        width=4,
    )
    draw.text((lx + 42, 662), "STARTING RATE", font=f_price_lbl, fill=muted)
    draw.text((lx + 42, 696), "Rs. 3,300 – 4,500 / sq.ft", font=f_price, fill=gold_light)

    # Total area badge beside price
    draw.rounded_rectangle(
        (lx + 1142, 636, lx + 1800, 778),
        radius=24,
        fill=(11, 56, 44, 255),
        outline=emerald,
        width=3,
    )
    draw.text((lx + 1471, 684), "17,634 SQ.M", font=load_font(["Arial Black.ttf"], 50), fill=emerald, anchor="mm")
    draw.text(
        (lx + 1471, 738),
        "Near VTP Monarque  •  Mula River End",
        font=load_font(["Arial Bold.ttf"], 25),
        fill=cream,
        anchor="mm",
    )

    # Divider line
    draw.line((lx, 818, lx + 1800, 818), fill=(150, 122, 68, 255), width=2)

    # Amenities heading & 2-column grid
    draw.text((lx, 842), "PROJECT AMENITIES", font=f_eyebrow, fill=gold_light)
    amenities_left = [
        "Grand Entrance Gate & Security",
        "Shri Datta Mandir (Riverfront)",
        "20 ft Concrete Road (to 18m Black Rd)",
        "Solar Street Lights & CCTV",
    ]
    amenities_right = [
        "Underground Electricity & Transformer",
        "Covered Stormwater Drainage System",
        "Well-Fed Drinking Water Supply",
        "Jogging Path & Avenue Trees",
    ]
    for i, text in enumerate(amenities_left):
        yy = 894 + i * 60
        draw.ellipse((lx, yy + 10, lx + 20, yy + 30), fill=gold_light)
        draw.text((lx + 36, yy), text, font=f_amen, fill=cream)
    for i, text in enumerate(amenities_right):
        yy = 894 + i * 60
        rx = lx + 920
        draw.ellipse((rx, yy + 10, rx + 20, yy + 30), fill=gold_light)
        draw.text((rx + 36, yy), text, font=f_amen, fill=cream)

    # Connectivity distances strip (wrapped cleanly across 2 rows inside left column)
    draw.text((lx, 1152), "PRIME CONNECTIVITY", font=f_dist_lbl, fill=gold_light)
    dists = [
        ("VTP Monarque", "850 m"),
        ("Blue Ridge", "2.8 km"),
        ("Bliss Intl. School", "3.0 km"),
        ("Wipro Circle", "3.7 km"),
        ("Ruby Hall Clinic", "3.8 km"),
        ("Shivaji Chowk", "4.0 km"),
        ("Orchid Hotel", "5.0 km"),
    ]
    max_right = lx + 1800
    px_cursor = lx
    row_y = 1198
    for name, val in dists:
        label = f"{name}:  {val}"
        bbox = draw.textbbox((0, 0), label, font=f_dist)
        tw = bbox[2] - bbox[0]
        bw = tw + 42
        if px_cursor + bw > max_right:
            px_cursor = lx
            row_y += 72
        draw.rounded_rectangle(
            (px_cursor, row_y, px_cursor + bw, row_y + 58),
            radius=16,
            fill=(22, 38, 68, 255),
            outline=gold,
            width=2,
        )
        draw.text((px_cursor + bw // 2, row_y + 29), label, font=f_dist, fill=cream, anchor="mm")
        px_cursor += bw + 16

    # ── RIGHT QR SHOWCASE CARD ──
    draw_qr_card(
        img=img,
        url=url,
        x0=2060,
        y0=116,
        x1=W - 110,
        y1=1322,
        gold=gold,
        gold_light=gold_light,
        cream=cream,
    )

    # ── BOTTOM GOLD CALL-TO-ACTION STRIP ──
    bar_y0, bar_y1 = 1380, H - 56
    draw.rectangle((56, bar_y0, W - 56, bar_y1), fill=gold)
    # Dark bevel inner line
    draw.line((56, bar_y0, W - 56, bar_y0), fill=gold_light, width=4)

    f_cta = load_font(["Arial Black.ttf", "Arial Bold.ttf"], 54)
    f_phone = load_font(["Arial Black.ttf", "Arial Bold.ttf"], 64)
    draw.text(
        (135, (bar_y0 + bar_y1) // 2),
        "BOOK YOUR SITE VISIT TODAY",
        font=f_cta,
        fill=(14, 22, 38, 255),
        anchor="lm",
    )
    draw.text(
        (W - 135, (bar_y0 + bar_y1) // 2),
        f"CALL / WHATSAPP:  {phone}",
        font=f_phone,
        fill=(14, 22, 38, 255),
        anchor="rm",
    )

    img.convert("RGB").save(output_path, "PNG", dpi=(150, 150))
    return output_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate Audambar flex banner PNG with QR code")
    parser.add_argument(
        "--url",
        default="https://audambar-explorer-api.onrender.com",
        help="Website URL encoded in the QR code",
    )
    parser.add_argument(
        "--phone",
        default="+91 98503 35848",
        help="Contact phone/WhatsApp number displayed on the banner",
    )
    parser.add_argument(
        "--output",
        default="assets/audambar_flex_board.png",
        help="Output PNG path",
    )
    args = parser.parse_args()
    out = generate_flex_board(args.url, args.phone, Path(args.output))
    print(f"Generated flex board: {out.resolve()} ({W}x{H} px, URL={args.url})")


if __name__ == "__main__":
    main()
