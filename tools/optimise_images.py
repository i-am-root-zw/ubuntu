"""
Image optimisation helper (development only - not required on the server).

Usage:  python tools/optimise_images.py
Requires: pip install pillow

- Builds web-ready logo / favicon variants from "UBUNTU LOGO.png"
- Converts supplied photographs and any generated photographs in images/src/
  into responsive WebP files inside images/.
"""
from pathlib import Path
from PIL import Image, ImageOps

Image.MAX_IMAGE_PIXELS = None
ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / "images"
SRC = IMG / "src"
(IMG / "brand").mkdir(parents=True, exist_ok=True)
(IMG / "photos").mkdir(parents=True, exist_ok=True)


def logo():
    src = ROOT / "UBUNTU LOGO.png"
    if not src.exists():
        return
    im = Image.open(src).convert("RGBA")
    w, h = im.size
    # Full stacked logo (original proportions preserved)
    for width in (320, 640):
        r = im.resize((width, round(h * width / w)), Image.LANCZOS)
        r.save(IMG / "brand" / f"ubuntu-purchasing-center-logo-{width}.png", optimize=True)
        r.save(IMG / "brand" / f"ubuntu-purchasing-center-logo-{width}.webp", quality=92, method=6)
    # Brand mark (upper symbol only, no alteration) for favicons
    mark = im.crop((0, 0, w, round(h * 0.60)))
    mark = mark.crop(mark.getbbox())
    mw, mh = mark.size
    side = max(mw, mh)
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(mark, ((side - mw) // 2, (side - mh) // 2), mark)
    for s in (32, 192, 512):
        canvas.resize((s, s), Image.LANCZOS).save(IMG / "brand" / f"favicon-{s}.png", optimize=True)
    canvas.resize((64, 64), Image.LANCZOS).save(ROOT / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
    # Apple touch icon (opaque white background, padded)
    at = Image.new("RGBA", (180, 180), (255, 255, 255, 255))
    m = canvas.resize((140, 140), Image.LANCZOS)
    at.paste(m, (20, 20), m)
    at.convert("RGB").save(IMG / "brand" / "apple-touch-icon.png", optimize=True)
    # Open Graph image 1200x630 - logo on brand cream
    og = Image.new("RGB", (1200, 630), (247, 241, 234))
    lw = 560
    lg = im.resize((lw, round(h * lw / w)), Image.LANCZOS)
    og.paste(lg, ((1200 - lw) // 2, (630 - lg.size[1]) // 2), lg)
    og.save(IMG / "brand" / "og-image.jpg", quality=88, optimize=True)


PHOTOS = {
    "IMG-20261222-WA0022.jpg": "ubuntu-team-tagline-business-expo",
    "IMG-20261222-WA0023.jpg": "ubuntu-team-business-expo",
    "IMG-20261222-WA0024.jpg": "ubuntu-stakeholder-engagement",
    "IMG-20261222-WA0025.jpg": "ubuntu-team-stakeholder-discussion",
}


def save_variants(im, name, widths):
    im = ImageOps.exif_transpose(im).convert("RGB")
    for wdt in widths:
        if im.width < wdt:
            wdt = im.width
        r = im.resize((wdt, round(im.height * wdt / im.width)), Image.LANCZOS)
        r.save(IMG / "photos" / f"{name}-{wdt}.webp", quality=78, method=6)
    print("ok", name, im.size)


def photos():
    for f, name in PHOTOS.items():
        p = ROOT / f
        if p.exists():
            save_variants(Image.open(p), name, (480, 960, 1280))
    if SRC.exists():
        for p in sorted(SRC.iterdir()):
            if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp"):
                im = Image.open(p)
                widths = (960, 1920) if p.stem.startswith("hero") else (640, 1200)
                save_variants(im, p.stem, widths)


if __name__ == "__main__":
    logo()
    photos()
