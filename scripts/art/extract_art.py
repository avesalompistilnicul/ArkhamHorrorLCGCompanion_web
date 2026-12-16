"""Extract the decorative artwork the app uses from the core Rulebook PDF, sized and compressed for the web.

Usage: python3 scripts/art/extract_art.py [public/pdfs/Rulebook.pdf]
Writes src/assets/art/*.webp (with the PDF's soft-edged alpha) and src/assets/art/paper.jpg;
the app imports them, so Vite fingerprints them and the PWA precaches them.
Needs poppler's pdfimages and Pillow (pip install pillow).

Each picture is named by its Rulebook page and PDF object id (pdfimages -list shows both).
To add one: find it with `pdfimages -list -f <page> -l <page> Rulebook.pdf`, add a line to ART,
run this script, and look at the result on parchment before using it.
"""
import os, subprocess, sys, tempfile
from PIL import Image

OUT = 'src/assets/art'
# name: (page, object id, output width, webp quality, crop box as fractions (l, t, r, b) or None)
ART = {
    'arkham':     (5, 1118, 960, 66, None),   # Arkham skyline under the asylum: main menu
    'manor':      (40, 3998, 420, 70, None),  # manor at dusk: New campaign tile
    'attack':     (16, 2356, 420, 70, None),  # attack in an alley: standalone scenario tile
    'detectives': (39, 3991, 420, 70, None),  # investigator and policeman: one-shot tile
    'lantern':    (21, 2676, 420, 70, None),  # investigator with a lantern: quick game tile
    'flame':      (47, 4142, 820, 68, (0.04, 0.2, 0.96, 0.68)),  # burning cultist: Brethren of Ash
    'gargoyle':   (19, 2601, 820, 66, (0.06, 0.22, 0.94, 0.74)),  # winged horror: Children of Blood
    'study':      (33, 3076, 700, 68, (0.04, 0.26, 0.9, 0.8)),  # lamp-lit study: Traces to Nowhere
}
PAPER = (2, 81, 1200, (0.08, 0.06, 0.92, 0.86))  # page background, without its green frame


def extract(pdf, page, obj, tmp):
    """Return the RGBA image with object id obj on page, using its soft mask as alpha."""
    listing = subprocess.run(['pdfimages', '-list', '-f', str(page), '-l', str(page), pdf],
                             capture_output=True, text=True, check=True).stdout.splitlines()[2:]
    rows = [l.split() for l in listing]
    idx = next(i for i, r in enumerate(rows) if r[2] == 'image' and int(r[10]) == obj)
    prefix = os.path.join(tmp, f'p{page}')
    subprocess.run(['pdfimages', '-png', '-f', str(page), '-l', str(page), pdf, prefix], check=True)
    rgb = Image.open(f'{prefix}-{idx:03d}.png').convert('RGB')
    if idx + 1 < len(rows) and rows[idx + 1][2] == 'smask':
        rgb.putalpha(Image.open(f'{prefix}-{idx + 1:03d}.png').convert('L').resize(rgb.size))
    return rgb


def crop(im, box):
    if not box:
        return im
    w, h = im.size
    return im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))


def main():
    pdf = sys.argv[1] if len(sys.argv) > 1 else 'public/pdfs/Rulebook.pdf'
    os.makedirs(OUT, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for name, (page, obj, width, q, box) in ART.items():
            im = crop(extract(pdf, page, obj, tmp), box)
            im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
            path = os.path.join(OUT, f'{name}.webp')
            im.save(path, 'WEBP', quality=q, method=6, alpha_quality=60)
            print(path, im.size, os.path.getsize(path) // 1024, 'KB')
        page, obj, width, box = PAPER
        im = crop(extract(pdf, page, obj, tmp).convert('RGB'), box)
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        path = os.path.join(OUT, 'paper.jpg')
        im.save(path, 'JPEG', quality=62, optimize=True, progressive=True)
        print(path, im.size, os.path.getsize(path) // 1024, 'KB')


if __name__ == '__main__':
    main()
