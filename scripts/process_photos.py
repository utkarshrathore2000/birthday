#!/usr/bin/env python3
"""
Process birthday photos: crop screenshots, dedupe, subtle enhance, build manifest.
"""

from __future__ import annotations

import json
import math
import re
import shutil
from pathlib import Path

from PIL import Image, ImageEnhance, ImageFilter, ImageOps, ImageStat

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src" / "assets" / "images"
OUT = ROOT / "src" / "assets" / "processed"
MANIFEST = ROOT / "src" / "data" / "photosManifest.json"

YEARS = ["2020", "2021", "2022", "2023", "2024", "2025", "2026"]
IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"}

CAPTIONS = [
    "Little moments, big memories",
    "Another year, another chapter",
    "Smiles that stayed",
    "Moments worth keeping",
    "From then to now ✨",
    "A sweet moment to keep forever",
    "Soft light, happy hearts",
    "One more memory for the lane",
]

ANIMATIONS = [
    "ken-burns",
    "polaroid",
    "floating-collage",
    "stacked-cards",
    "film-strip",
    "glass-card",
    "flip-reveal",
    "parallax",
    "shuffle",
]

YEAR_INTROS = {
    "2020": "Where it all began — quiet days, bright beginnings.",
    "2021": "New chapters, new laughter, new light.",
    "2022": "Growing brighter with every smile.",
    "2023": "Pretty moments and happy chaos.",
    "2024": "Golden memories, candid joy.",
    "2025": "The glow keeps getting stronger.",
    "2026": "Right here, right now — still shining.",
}


def slugify(name: str) -> str:
    base = Path(name).stem.lower()
    base = re.sub(r"[^a-z0-9]+", "-", base).strip("-")
    return base or "photo"


def luminance(rgb: tuple[int, int, int]) -> float:
    r, g, b = rgb[:3]
    return 0.299 * r + 0.587 * g + 0.114 * b


def is_near_uniform_row(pixels: list[tuple], tolerance: float = 18.0) -> bool:
    if len(pixels) < 8:
        return False
    lum = [luminance(p) for p in pixels]
    return max(lum) - min(lum) <= tolerance


def is_dark_border_row(pixels: list[tuple], threshold: float = 28.0) -> bool:
    lum = [luminance(p) for p in pixels]
    return sum(lum) / len(lum) < threshold


def detect_content_box(img: Image.Image) -> tuple[int, int, int, int]:
    """Crop black borders and screenshot chrome (status bars, nav bars)."""
    rgb = img.convert("RGB")
    w, h = rgb.size
    pixels = rgb.load()

    top = 0
    bottom = h - 1
    left = 0
    right = w - 1

    # Remove black / near-black borders
    while top < h:
        row = [pixels[x, top] for x in range(0, w, max(1, w // 120))]
        if not is_dark_border_row(row):
            break
        top += 1

    while bottom > top:
        row = [pixels[x, bottom] for x in range(0, w, max(1, w // 120))]
        if not is_dark_border_row(row):
            break
        bottom -= 1

    while left < w:
        col = [pixels[left, y] for y in range(top, bottom + 1, max(1, (bottom - top) // 120))]
        if not is_dark_border_row(col):
            break
        left += 1

    while right > left:
        col = [pixels[right, y] for y in range(top, bottom + 1, max(1, (bottom - top) // 120))]
        if not is_dark_border_row(col):
            break
        right -= 1

    # Screenshot UI: uniform top/bottom strips (status bar, gallery controls)
    status_h = max(12, int(h * 0.055))
    nav_h = max(12, int(h * 0.07))

    strip_top = top + min(status_h, (bottom - top) // 6)
    for y in range(top, strip_top):
        row = [pixels[x, y] for x in range(left, right, max(1, (right - left) // 100))]
        if is_near_uniform_row(row, tolerance=22):
            top = y + 1

    strip_bottom = bottom - min(nav_h, (bottom - top) // 5)
    for y in range(bottom, strip_bottom, -1):
        row = [pixels[x, y] for x in range(left, right, max(1, (right - left) // 100))]
        if is_near_uniform_row(row, tolerance=22):
            bottom = y - 1

  # Side gallery margins on tall screenshots
    aspect = w / max(h, 1)
    if aspect < 0.72 or aspect > 2.2:
        margin = max(4, int(w * 0.02))
        for x in range(left, left + margin * 3):
            col = [pixels[x, y] for y in range(top, bottom, max(1, (bottom - top) // 80))]
            if is_near_uniform_row(col, tolerance=20):
                left = x + 1
        for x in range(right, right - margin * 3, -1):
            col = [pixels[x, y] for y in range(top, bottom, max(1, (bottom - top) // 80))]
            if is_near_uniform_row(col, tolerance=20):
                right = x - 1

    min_w = int(w * 0.55)
    min_h = int(h * 0.55)
    if right - left < min_w or bottom - top < min_h:
        return (0, 0, w, h)

    pad = 2
    return (
        max(0, left - pad),
        max(0, top - pad),
        min(w, right + pad + 1),
        min(h, bottom + pad + 1),
    )


def average_hash(img: Image.Image, size: int = 12) -> int:
    gray = ImageOps.grayscale(img).resize((size, size), Image.Resampling.LANCZOS)
    pixels = list(gray.getdata())
    avg = sum(pixels) / len(pixels)
    bits = 0
    for i, p in enumerate(pixels):
        if p >= avg:
            bits |= 1 << i
    return bits


def hamming(a: int, b: int) -> int:
    return (a ^ b).bit_count()


def subtle_enhance(img: Image.Image) -> Image.Image:
    """Gentle clarity boost — no face alteration."""
    rgb = img.convert("RGB")
    stat = ImageStat.Stat(rgb)
    mean_lum = sum(stat.mean[:3]) / 3

    brightness = 1.04 if mean_lum < 110 else 1.02 if mean_lum < 140 else 1.0
    contrast = 1.06 if mean_lum < 120 else 1.03
    sharpness = 1.08

    out = ImageEnhance.Brightness(rgb).enhance(brightness)
    out = ImageEnhance.Contrast(out).enhance(contrast)
    out = ImageEnhance.Sharpness(out).enhance(sharpness)
    return out


def score_photo(img: Image.Image, path: Path) -> float:
    w, h = img.size
    area = w * h
    aspect = w / max(h, 1)

    area_score = min(math.log10(max(area, 1)) / 6.5, 1.0) * 40
    portrait_bonus = 12 if 0.65 <= aspect <= 0.95 else 6 if 0.5 <= aspect <= 1.2 else 0

    stat = ImageStat.Stat(img.convert("RGB"))
    mean_lum = sum(stat.mean[:3]) / 3
    lum_score = 20 if 70 <= mean_lum <= 200 else 8 if 45 <= mean_lum <= 220 else 0

    # Prefer non-screenshot-looking ratios slightly
    ratio_score = 8 if 0.6 <= aspect <= 1.1 else 4

    name_bonus = 0
    lower = path.name.lower()
    if "screenshot" in lower or "pasted" in lower:
        name_bonus -= 8

    return area_score + portrait_bonus + lum_score + ratio_score + name_bonus


def process_image(src_path: Path, dest_path: Path) -> Image.Image:
    with Image.open(src_path) as im:
        im = ImageOps.exif_transpose(im)
        box = detect_content_box(im)
        cropped = im.crop(box) if box != (0, 0, im.width, im.height) else im.copy()
        enhanced = subtle_enhance(cropped)

        dest_path.parent.mkdir(parents=True, exist_ok=True)
        if dest_path.suffix.lower() in {".jpg", ".jpeg"}:
            enhanced.save(dest_path, "JPEG", quality=92, optimize=True)
        elif dest_path.suffix.lower() == ".png":
            enhanced.save(dest_path, "PNG", optimize=True)
        else:
            enhanced.save(dest_path, "WEBP", quality=90, method=6)
        return enhanced


def collect_sources() -> list[tuple[str, Path]]:
    items: list[tuple[str, Path]] = []
    for year in YEARS:
        folder = SRC / year
        if not folder.is_dir():
            continue
        for path in sorted(folder.iterdir()):
            if path.suffix.lower() in IMAGE_EXTS and path.is_file():
                items.append((year, path))
    return items


def main() -> None:
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True, exist_ok=True)
    MANIFEST.parent.mkdir(parents=True, exist_ok=True)

    seen_hashes: list[tuple[int, str]] = []
    processed: list[dict] = []
    counters: dict[str, int] = {}

    for year, src_path in collect_sources():
        try:
            with Image.open(src_path) as probe:
                probe = ImageOps.exif_transpose(probe)
                box = detect_content_box(probe)
                preview = probe.crop(box) if box != (0, 0, probe.width, probe.height) else probe.copy()
                preview = preview.convert("RGB")
                phash = average_hash(preview.resize((256, 256), Image.Resampling.LANCZOS))

            duplicate = False
            for existing_hash, existing_id in seen_hashes:
                if hamming(phash, existing_hash) <= 10:
                    duplicate = True
                    break
            if duplicate:
                continue

            counters[year] = counters.get(year, 0) + 1
            idx = counters[year]
            ext = ".jpg" if src_path.suffix.lower() in {".jpg", ".jpeg"} else ".webp"
            dest_name = f"{year}-{idx:03d}-{slugify(src_path.name)[:40]}{ext}"
            dest_path = OUT / year / dest_name

            final_img = process_image(src_path, dest_path)
            w, h = final_img.size
            score = score_photo(final_img, src_path)
            anim = ANIMATIONS[(idx + int(year)) % len(ANIMATIONS)]
            caption = CAPTIONS[(idx + int(year)) % len(CAPTIONS)]

            photo_id = f"{year}-{idx:03d}"
            seen_hashes.append((phash, photo_id))

            processed.append(
                {
                    "id": photo_id,
                    "year": year,
                    "src": f"/src/assets/processed/{year}/{dest_name}",
                    "width": w,
                    "height": h,
                    "aspect": round(w / max(h, 1), 3),
                    "score": round(score, 2),
                    "animation": anim,
                    "caption": caption,
                }
            )
        except Exception as exc:
            print(f"Skip {src_path}: {exc}")

    # Mark hero + featured per year
    by_year: dict[str, list[dict]] = {y: [] for y in YEARS}
    for p in processed:
        by_year[p["year"]].append(p)

    heroes: list[dict] = []
    for year in YEARS:
        photos = sorted(by_year[year], key=lambda x: x["score"], reverse=True)
        if photos:
            photos[0]["featured"] = True
            heroes.append(photos[0])

    global_hero = max(processed, key=lambda x: x["score"]) if processed else None
    if global_hero:
        global_hero["hero"] = True

    manifest = {
        "generatedAt": __import__("datetime").datetime.now().isoformat(),
        "totalPhotos": len(processed),
        "years": YEARS,
        "yearIntros": YEAR_INTROS,
        "heroId": global_hero["id"] if global_hero else None,
        "photos": processed,
        "stats": {y: len(by_year[y]) for y in YEARS},
    }

    MANIFEST.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Processed {len(processed)} photos -> {OUT}")
    print(f"Manifest -> {MANIFEST}")
    for y in YEARS:
        print(f"  {y}: {len(by_year[y])} photos")


if __name__ == "__main__":
    main()
