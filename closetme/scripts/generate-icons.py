"""Gera os ícones e a imagem de abertura do ClosetMe em assets/images/.

Uso (na pasta closetme):  python -I scripts/generate-icons.py
Requer Pillow. O desenho segue o logo da tela de login: círculo amarelo com
contorno preto, sombra dura, cabide e um ponto rosa.
"""
from pathlib import Path
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(sys.argv[0]).resolve().parent.parent
OUT = ROOT / "assets" / "images"
FONT = ROOT / "node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/MaterialCommunityIcons.ttf"
HANGER = chr(983752)  # glifo "hanger" do MaterialCommunityIcons

LAVENDER = "#EDE5FD"
YELLOW = "#FEE36E"
PINK = "#FF8EB3"
INK = "#2B2B2B"


def logo(size: int, scale: float = 1.0, transparent: bool = True) -> Image.Image:
    """Logo centralizado; `scale` é a fração da imagem ocupada pelo círculo."""
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0) if transparent else LAVENDER)
    d = ImageDraw.Draw(img)
    diameter = size * scale
    border = max(2, round(diameter * 0.045))
    shadow = round(diameter * 0.05)
    x0 = (size - diameter) / 2 - shadow / 2
    y0 = (size - diameter) / 2 - shadow / 2
    box = [x0, y0, x0 + diameter, y0 + diameter]
    d.ellipse([box[0] + shadow, box[1] + shadow, box[2] + shadow, box[3] + shadow], fill=INK)
    d.ellipse(box, fill=YELLOW, outline=INK, width=border)

    font = ImageFont.truetype(str(FONT), round(diameter * 0.62))
    cx, cy = x0 + diameter / 2, y0 + diameter / 2
    d.text((cx, cy), HANGER, font=font, fill=INK, anchor="mm")

    dot = diameter * 0.24
    dx, dy = x0 + diameter * 0.74, y0 + diameter * 0.02
    d.ellipse([dx, dy, dx + dot, dy + dot], fill=PINK, outline=INK, width=max(2, border * 2 // 3))
    return img


def monochrome(size: int) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    font = ImageFont.truetype(str(FONT), round(size * 0.45))
    ImageDraw.Draw(img).text((size / 2, size / 2), HANGER, font=font, fill="white", anchor="mm")
    return img


OUT.mkdir(parents=True, exist_ok=True)
logo(1024, 0.7, transparent=False).save(OUT / "icon.png")
# Android adaptativo: o desenho fica dentro da área segura (66% central).
logo(1024, 0.55).save(OUT / "android-icon-foreground.png")
Image.new("RGBA", (1024, 1024), LAVENDER).save(OUT / "android-icon-background.png")
monochrome(1024).save(OUT / "android-icon-monochrome.png")
logo(512, 0.9).save(OUT / "splash-icon.png")
logo(96, 0.82, transparent=False).resize((48, 48), Image.LANCZOS).save(OUT / "favicon.png")
print("Ícones gerados em", OUT)
