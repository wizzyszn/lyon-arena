#!/usr/bin/env python3
"""Build the private Lyon Arena campaign preview.

Resizes and watermarks the campaign artwork, then encrypts each preview so the
files in site/assets/campaigns cannot be viewed without the passcode.

Usage:
    LYON_PREVIEW_PASSCODE='your passcode' python3 scripts/build-campaign-preview.py

Requires Pillow and cryptography.
"""
import base64
import hashlib
import json
import os
import sys
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageStat
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'site/assets/campaigns'
FONT = ROOT / 'Arena Varsity/04 Type/DejaVuSans-Bold.ttf'
ITERATIONS = 250_000
CHECK_TEXT = b'lyon-arena-preview'


def mark(im):
    im = im.convert('RGBA')
    w, h = im.size
    layer = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    size = max(11, int(w * 0.020))
    font = ImageFont.truetype(str(FONT), size)
    text = 'LYON ARENA PREVIEW'
    tracking = max(1, int(size * 0.14))
    widths = [d.textlength(c, font=font) for c in text]
    total = sum(widths) + tracking * (len(text) - 1)
    margin = int(w * 0.035)
    x, y = w - margin - total, h - margin - size
    region = im.convert('RGB').crop((int(w * 0.55), int(h * 0.85), w, h))
    lum = sum(ImageStat.Stat(region).mean) / 3
    if lum > 145:
        fill, stroke = (0, 0, 0, 110), (255, 255, 255, 70)
    else:
        fill, stroke = (255, 255, 255, 115), (0, 0, 0, 80)
    for c, cw in zip(text, widths):
        d.text((x, y), c, font=font, fill=fill, stroke_width=1, stroke_fill=stroke)
        x += cw + tracking
    return Image.alpha_composite(im, layer).convert('RGB')


def jobs():
    for i, name in enumerate(['01-blue-bag', '02-unpacked', '03-make-it-yours'], 1):
        yield ROOT / f'Instagram Launch/{name}.png', f'launch-{i:02}', 800
    retail = [
        '01-boutique-1', '02-boutique-2', '03-boutique-3', '04-soft-contrast',
        '05-black-&-grey', '06-red-in-focus', '07-olive-green', '08-off-duty',
        '09-easy-in-olive', '10-navy-&-grey', '11-double-denim',
    ]
    for i, name in enumerate(retail, 1):
        yield ROOT / f'Instagram Retail/{name}.png', f'retail-{i:02}', 800
    for src, out, width in [
        ('Feed.png', 'varsity-feed', 720),
        ('Story.png', 'varsity-story', 540),
        ('Profile.png', 'varsity-profile', 720),
    ]:
        yield ROOT / f'Arena Varsity/03 Social/{src}', out, width


def main():
    passcode = os.environ.get('LYON_PREVIEW_PASSCODE') or (sys.argv[1] if len(sys.argv) > 1 else '')
    if not passcode:
        sys.exit("Set LYON_PREVIEW_PASSCODE or pass the passcode as the first argument.")

    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob('*'):
        if old.suffix in {'.webp', '.enc'} or old.name == 'manifest.json':
            old.unlink()

    salt = os.urandom(16)
    key = hashlib.pbkdf2_hmac('sha256', passcode.encode(), salt, ITERATIONS, 32)
    aes = AESGCM(key)

    def encrypt(data):
        iv = os.urandom(12)
        return iv, aes.encrypt(iv, data, None)

    check_iv, check_data = encrypt(CHECK_TEXT)
    manifest = {
        'version': 1,
        'iterations': ITERATIONS,
        'salt': base64.b64encode(salt).decode(),
        'check': {
            'iv': base64.b64encode(check_iv).decode(),
            'data': base64.b64encode(check_data).decode(),
        },
        'files': {},
    }

    total = 0
    for source, name, width in jobs():
        im = Image.open(source)
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        im = mark(im)
        buffer = BytesIO()
        im.save(buffer, 'WEBP', quality=82, method=6)
        data = buffer.getvalue()
        iv, encrypted = encrypt(data)
        (OUT / f'{name}.enc').write_bytes(encrypted)
        manifest['files'][name] = base64.b64encode(iv).decode()
        total += len(encrypted)
        print(f'{name}.enc  {im.width}x{im.height}  {len(encrypted) // 1024}KB')

    (OUT / 'manifest.json').write_text(json.dumps(manifest, separators=(',', ':')))
    print(f'{len(manifest["files"])} previews encrypted, {total // 1024}KB total')


if __name__ == '__main__':
    main()
