"""Generate square, adaptive Android, PWA, and Windows ICO icons from public/brand-logo.jpg."""

from __future__ import annotations

import pathlib
import struct
from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC_LOGO = ROOT / "public" / "brand-logo.jpg"
BG_COLOR = (4, 10, 20, 255)  # #040a14 matching the wide cyber banner


def fit_banner(
    logo: Image.Image,
    width: int,
    height: int,
    max_w_ratio: float = 0.94,
    max_h_ratio: float = 0.88,
    bg: tuple[int, int, int, int] = BG_COLOR,
) -> Image.Image:
    canvas = Image.new("RGBA", (width, height), bg)
    avail_w = max(1, int(round(width * max_w_ratio)))
    avail_h = max(1, int(round(height * max_h_ratio)))
    scale = min(avail_w / logo.width, avail_h / logo.height)
    tw = max(1, int(round(logo.width * scale)))
    th = max(1, int(round(logo.height * scale)))
    resized = logo.resize((tw, th), Image.Resampling.LANCZOS)
    x = (width - tw) // 2
    y = (height - th) // 2
    canvas.paste(resized, (x, y), resized)
    return canvas


def to_round_icon(img: Image.Image) -> Image.Image:
    mask = Image.new("L", img.size, 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse((0, 0, img.size[0] - 1, img.size[1] - 1), fill=255)
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


def read_png_size(path: pathlib.Path) -> tuple[int, int]:
    with path.open("rb") as f:
        data = f.read(24)
    return struct.unpack(">II", data[16:24])


def main() -> None:
    if not SRC_LOGO.exists():
        raise FileNotFoundError(f"Missing source logo: {SRC_LOGO}")

    logo = Image.open(SRC_LOGO).convert("RGBA")

    # Web / PWA PNG icons
    for size in (192, 512):
        out = fit_banner(logo, size, size, max_w_ratio=0.94, max_h_ratio=0.88)
        out.save(ROOT / "public" / f"icon-{size}.png", format="PNG")

    # Electron Desktop PNG + Windows multi-size ICO
    electron_dir = ROOT / "electron"
    icon_512 = fit_banner(logo, 512, 512, max_w_ratio=0.94, max_h_ratio=0.88)
    icon_512.save(electron_dir / "icon.png", format="PNG")
    icon_512.save(
        electron_dir / "icon.ico",
        format="ICO",
        sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)],
    )

    # Android mipmaps & splashes (overwrite exact target dimensions)
    res_dir = ROOT / "android" / "app" / "src" / "main" / "res"
    for png_path in sorted(res_dir.glob("**/*.png")):
        w, h = read_png_size(png_path)
        name = png_path.name
        if name == "ic_launcher_foreground.png":
            img = fit_banner(
                logo,
                w,
                h,
                max_w_ratio=0.64,
                max_h_ratio=0.64,
                bg=(0, 0, 0, 0),
            )
        elif name == "ic_launcher_round.png":
            base = fit_banner(logo, w, h, max_w_ratio=0.9, max_h_ratio=0.86)
            img = to_round_icon(base)
        elif name == "splash.png":
            img = fit_banner(logo, w, h, max_w_ratio=0.82, max_h_ratio=0.72)
        else:
            img = fit_banner(logo, w, h, max_w_ratio=0.92, max_h_ratio=0.88)
        img.save(png_path, format="PNG")

    print("All icons generated cleanly from", SRC_LOGO)


if __name__ == "__main__":
    main()
