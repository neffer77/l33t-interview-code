#!/usr/bin/env python3
"""Draw the small native-resolution reward props. Run from the repo root."""
from pathlib import Path

from PIL import Image, ImageDraw


OUT = Path("assets/job-markers")
OUT.mkdir(parents=True, exist_ok=True)
SIZE = (26, 24)


def plaque():
    image = Image.new("RGBA", SIZE)
    d = ImageDraw.Draw(image)
    # Ground contact, from upper-left light toward a cooler right face.
    d.polygon([(3, 20), (13, 16), (23, 20), (13, 23)], fill="#29362db0")
    d.polygon([(7, 17), (13, 14), (19, 17), (19, 19), (13, 22), (7, 19)], fill="#343a34")
    d.polygon([(8, 17), (13, 15), (18, 17), (13, 20)], fill="#aaa389")
    d.polygon([(8, 17), (13, 20), (13, 21), (8, 19)], fill="#746d58")
    d.polygon([(11, 11), (15, 10), (16, 16), (13, 18), (11, 17)], fill="#47483d")
    d.polygon([(5, 4), (16, 0), (20, 2), (20, 11), (9, 16), (5, 13)], fill="#392e24")
    d.polygon([(6, 4), (16, 1), (19, 3), (9, 7)], fill="#e6ca90")
    d.polygon([(9, 7), (19, 3), (19, 10), (9, 14)], fill="#a87337")
    d.polygon([(10, 8), (18, 5), (18, 9), (10, 12)], fill="#e2b65f")
    d.polygon([(6, 5), (8, 7), (8, 13), (6, 12)], fill="#7b542d")
    d.line([(12, 10), (16, 8)], fill="#fff0ad")
    d.point((11, 11), fill="#6f4727")
    return image


def sign():
    image = Image.new("RGBA", SIZE)
    d = ImageDraw.Draw(image)
    d.polygon([(3, 20), (13, 16), (24, 20), (14, 23)], fill="#263528a8")
    d.polygon([(7, 18), (9, 14), (11, 17), (13, 14), (14, 19), (11, 21), (7, 20)], fill="#355844")
    d.polygon([(9, 18), (11, 16), (11, 19), (10, 20)], fill="#719059")
    d.polygon([(12, 4), (15, 3), (16, 5), (16, 20), (13, 22), (12, 21)], fill="#3b2d24")
    d.polygon([(13, 5), (15, 4), (15, 20), (13, 21)], fill="#9a6844")
    # Long asymmetric plank with a cut-out arrow silhouette, readable in monochrome.
    d.polygon([(3, 8), (14, 3), (14, 1), (24, 4), (16, 14), (15, 11), (4, 16), (3, 14)], fill="#2b3330")
    d.polygon([(4, 9), (15, 4), (15, 3), (22, 5), (16, 11), (15, 9), (4, 14)], fill="#577f70")
    d.line([(4, 9), (14, 5), (15, 4)], fill="#a7c0a0")
    d.line([(6, 12), (13, 9), (16, 8), (19, 6)], fill="#d2ddac", width=2)
    d.point((7, 11), fill="#e4c482")
    return image


def crate():
    image = Image.new("RGBA", SIZE)
    d = ImageDraw.Draw(image)
    d.polygon([(1, 18), (13, 13), (25, 18), (13, 23)], fill="#26312ab0")
    # Keep a low, wide isometric silhouette, unlike the taller plaque and sign.
    d.polygon([(2, 8), (13, 2), (24, 7), (24, 16), (13, 22), (2, 17)], fill="#3f3026")
    d.polygon([(3, 8), (13, 3), (23, 7), (13, 13)], fill="#c09359")
    d.polygon([(3, 10), (13, 14), (13, 21), (3, 16)], fill="#875039")
    d.polygon([(14, 14), (23, 9), (23, 16), (14, 21)], fill="#a56b44")
    d.line([(5, 9), (15, 4)], fill="#e4b875")
    d.line([(10, 11), (19, 6)], fill="#845238")
    d.line([(4, 13), (12, 17)], fill="#603d31")
    d.line([(9, 12), (9, 18)], fill="#ce9c5b")
    d.polygon([(15, 13), (22, 9), (22, 15), (15, 19)], fill="#e4d49b")
    d.line([(16, 15), (17, 16), (21, 11)], fill="#315745", width=2)
    return image


crate().save(OUT / "depot-crate.png", optimize=True)
plaque().save(OUT / "address-plaque.png", optimize=True)
sign().save(OUT / "wayfinding-sign.png", optimize=True)
