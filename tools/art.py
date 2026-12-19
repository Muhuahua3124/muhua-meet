"""Procedural artwork for muhua-meet.

Everything here is generated from noise and light so the site owns its
visual language: night, water, minerals, trajectories.
"""
from __future__ import annotations

import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RNG = np.random.default_rng(20250124)
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "src", "assets", "art")
os.makedirs(OUT, exist_ok=True)


def smooth_noise(w: int, h: int, scale: float, rng=RNG) -> np.ndarray:
    sw, sh = max(2, int(w / scale)), max(2, int(h / scale))
    base = rng.random((sh, sw)).astype(np.float32)
    im = Image.fromarray((base * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    return np.asarray(im, dtype=np.float32) / 255.0


def fbm(w: int, h: int, scale: float, octaves: int = 5, persistence: float = 0.5, rng=RNG) -> np.ndarray:
    total = np.zeros((h, w), np.float32)
    amp, norm, s = 1.0, 0.0, scale
    for _ in range(octaves):
        total += amp * smooth_noise(w, h, s, rng)
        norm += amp
        amp *= persistence
        s /= 2.0
    out = total / norm
    lo, hi = out.min(), out.max()
    return (out - lo) / (hi - lo + 1e-6)


def colorize(t: np.ndarray, stops) -> np.ndarray:
    xs = [s[0] for s in stops]
    out = np.zeros(t.shape + (3,), np.float32)
    for c in range(3):
        out[..., c] = np.interp(t, xs, [s[1][c] for s in stops])
    return out


def radial(w: int, h: int, cx: float, cy: float, radius: float) -> np.ndarray:
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((xx / w - cx) * 1.0) ** 2 + ((yy / h - cy) * (h / w)) ** 2)
    return np.clip(1.0 - d / radius, 0.0, 1.0)


def vignette(img: np.ndarray, strength: float = 0.55) -> np.ndarray:
    h, w = img.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((xx / w - 0.5) * 1.2) ** 2 + ((yy / h - 0.5) * 1.0) ** 2)
    v = np.clip(1.0 - strength * np.clip((d - 0.25) / 0.65, 0, 1) ** 1.7, 0, 1)
    return img * v[..., None]


def grain(img: np.ndarray, amount: float = 0.012, rng=RNG) -> np.ndarray:
    n = rng.normal(0, amount, img.shape[:2]).astype(np.float32)
    return img + n[..., None]


def soft_blur(arr: np.ndarray, r: float) -> np.ndarray:
    im = Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8))
    im = im.filter(ImageFilter.GaussianBlur(r))
    return np.asarray(im, dtype=np.float32) / 255.0


def save(img: np.ndarray, name: str, quality: int = 84):
    im = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
    path = os.path.join(OUT, name)
    im.save(path, quality=quality, subsampling=1, optimize=True, progressive=True)
    print(name, im.size, round(os.path.getsize(path) / 1024), "KB")


def add_glow(img: np.ndarray, x: int, y: int, radius: int, color, power: float = 1.0):
    h, w = img.shape[:2]
    x0, x1 = max(0, x - radius), min(w, x + radius)
    y0, y1 = max(0, y - radius), min(h, y + radius)
    if x0 >= x1 or y0 >= y1:
        return
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    d = np.sqrt((xx - x) ** 2 + (yy - y) ** 2) / radius
    g = np.clip(1 - d, 0, 1) ** 3 * power
    img[y0:y1, x0:x1] += g[..., None] * np.array(color, np.float32)


# ----------------------------------------------------------------------------
# 1. starry night over the rhone
# ----------------------------------------------------------------------------
def make_starry(w=1400, h=1750):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u, v = xx / w, yy / h
    large = fbm(w, h, 300, 4)
    mid = fbm(w, h, 110, 5)
    fine = fbm(w, h, 26, 3)

    # slow vortices: the sky bends around two invisible centres
    def swirl(cx, cy, spin, radius):
        dx, dy = u - cx, (v - cy) * (h / w)
        r = np.sqrt(dx * dx + dy * dy) + 1e-5
        a = np.arctan2(dy, dx) + spin * np.exp(-r * radius) * 2.6
        return a, r

    a1, r1 = swirl(0.30, 0.24, 1.0, 4.2)
    a2, r2 = swirl(0.80, 0.15, -0.9, 5.0)
    band1 = 0.5 + 0.5 * np.sin(a1 * 2.0 + r1 * 11.0 + mid * 4.0)
    band2 = 0.5 + 0.5 * np.sin(a2 * 1.0 + r2 * 9.0 + mid * 3.0)

    sky_t = 0.30 * band1 + 0.22 * band2 + 0.30 * large + 0.18 * (1.15 - v)
    sky_t = np.clip((sky_t - 0.18) * 1.45, 0, 1) ** 1.35
    sky = colorize(
        sky_t,
        [
            (0.00, (0.010, 0.020, 0.055)),
            (0.20, (0.015, 0.045, 0.120)),
            (0.42, (0.020, 0.090, 0.200)),
            (0.60, (0.040, 0.180, 0.290)),
            (0.74, (0.110, 0.330, 0.360)),
            (0.85, (0.330, 0.540, 0.470)),
            (0.93, (0.760, 0.720, 0.450)),
            (1.00, (1.000, 0.900, 0.640)),
        ],
    )

    # stars: sharp cores, soft halos, rare cross flares
    stars = np.zeros((h, w, 3), np.float32)
    for i in range(74):
        sx = int(random.uniform(0.03, 0.97) * w)
        sy = int(random.uniform(0.03, 0.66) * h)
        big = i < 8
        core = 2 if not big else 3
        add_glow(stars, sx, sy, 12 if not big else 34, (1.0, 0.84, 0.48), 0.55 if not big else 0.95)
        add_glow(stars, sx, sy, core + 1, (1.0, 0.97, 0.85), 1.4)
        if big:
            flare = np.zeros_like(stars)
            yy2, xx2 = np.mgrid[0:h, 0:w]
            d = np.abs(yy2 - sy) + np.abs(xx2 - sx)
            spike = np.clip(1 - d / 46.0, 0, 1) ** 3 * 0.35
            stars += spike[..., None] * np.array([1.0, 0.85, 0.55], np.float32)
    sky = 1 - (1 - sky) * (1 - np.clip(stars, 0, 1))

    # water: a dark mirror with gold broken on it
    horizon = 0.665
    water_mask = np.clip((v - horizon) / (1 - horizon), 0, 1)[..., None]
    mirror = sky[::-1, :, :]
    shift = (np.sin(v[:, 0] * 120.0) * 5 + np.sin(v[:, 0] * 38.0 + 1.2) * 9).astype(np.int32)
    shifted = np.zeros_like(mirror)
    for y in range(h):
        shifted[y] = np.roll(mirror[y], int(shift[y]))
    water = soft_blur(shifted, 3.2) * np.array([0.30, 0.46, 0.52], np.float32)
    # horizontal painterly streaks: broken up by slow noise so they never band
    streak = 0.5 + 0.5 * np.sin(
        v * 190.0 + np.sin(u * 13.0 + 1.7) * 3.0 + np.sin(u * 5.0) * 1.6
    )
    streak = soft_blur(streak, 14.0) * (0.35 + 0.95 * large)
    water *= (0.93 + 0.12 * streak)[..., None]
    # gold specular under the brightest sky
    lum = shifted.mean(axis=2)
    gold = np.clip((lum - 0.42) * 2.2, 0, 1)[..., None] * np.array([1.0, 0.72, 0.35], np.float32)
    water += gold * (0.40 + 0.22 * streak)[..., None] * 0.7

    # shoreline
    shore = np.exp(-((v - horizon) ** 2) / (2 * 0.005 ** 2))[..., None]
    img = sky * (1 - water_mask) + water * water_mask
    img = img * (1 - shore * 0.38)

    # three gas lamps on the far bank
    for lx in (0.18, 0.25, 0.72):
        add_glow(img, int(lx * w), int(horizon * h) - 4, 26, (1.0, 0.62, 0.28), 0.35)
        add_glow(img, int(lx * w), int(horizon * h) + 18, 10, (1.0, 0.60, 0.26), 0.30)

    # impasto: coarse, quiet
    img *= (0.94 + 0.10 * fine)[..., None]
    img = vignette(img, 0.62)
    img = grain(img, 0.013)
    save(img, "star-rhone.jpg")


# ----------------------------------------------------------------------------
# 2. impression, sunrise
# ----------------------------------------------------------------------------
def make_sunrise(w=1400, h=1750):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u, v = xx / w, yy / h

    t = np.clip(v / 0.62, 0, 1)
    sky = colorize(
        t,
        [
            (0.00, (0.070, 0.090, 0.170)),
            (0.25, (0.150, 0.170, 0.280)),
            (0.45, (0.360, 0.300, 0.360)),
            (0.62, (0.620, 0.420, 0.380)),
            (0.78, (0.780, 0.520, 0.380)),
            (0.90, (0.880, 0.630, 0.400)),
            (1.00, (0.940, 0.740, 0.500)),
        ],
    )

    # soft haze bands
    haze = fbm(w, h, 90, 4)
    band = 0.5 + 0.5 * np.sin(v * 26.0 + haze * 6.0)
    sky = sky * (0.86 + 0.18 * band[..., None] * (1 - v[..., None]))

    # sun
    sx, sy = int(w * 0.50), int(h * 0.47)
    img = sky
    add_glow(img, sx, sy, int(w * 0.22), (0.95, 0.42, 0.18), 0.55)
    add_glow(img, sx, sy, int(w * 0.055), (1.0, 0.62, 0.26), 1.0)
    add_glow(img, sx, sy, int(w * 0.022), (1.0, 0.88, 0.55), 1.2)

    # water
    water = np.zeros_like(img)
    wm = (v > 0.62)[..., None]
    wt = np.clip((v - 0.62) / 0.38, 0, 1)
    water = colorize(
        wt,
        [
            (0.00, (0.300, 0.330, 0.380)),
            (0.30, (0.240, 0.300, 0.380)),
            (0.70, (0.170, 0.230, 0.300)),
            (1.00, (0.100, 0.140, 0.190)),
        ],
    )
    ripples = 0.5 + 0.5 * np.sin(v * 220.0 + np.sin(u * 18.0) * 3.0)
    water *= (0.85 + 0.18 * ripples)[..., None]
    # reflection of the sun as broken strokes
    refl = np.zeros((h, w), np.float32)
    col = np.exp(-((u - 0.5) ** 2) / (2 * 0.045 ** 2))
    for i in range(110):
        ry = random.uniform(0.63, 0.98)
        rw = random.uniform(0.01, 0.10)
        rx = 0.5 + random.uniform(-0.09, 0.09)
        a = random.uniform(0.20, 0.75)
        mask = np.exp(-((u - rx) ** 2) / (2 * rw ** 2)) * np.exp(-((v - ry) ** 2) / (2 * 0.006 ** 2))
        refl += mask * a
    water += (refl * col * (v > 0.62))[..., None] * np.array([1.0, 0.45, 0.18], np.float32)

    img = img * (1 - wm) + water * wm

    # two faint boats on the horizon
    pil = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
    d = ImageDraw.Draw(pil, "RGBA")
    for bx, bw, bh in [(0.36, 0.045, 0.010), (0.58, 0.060, 0.013), (0.70, 0.030, 0.008)]:
        d.polygon(
            [
                (w * bx, h * 0.615),
                (w * (bx + bw), h * 0.615),
                (w * (bx + bw * 0.72), h * (0.615 + bh)),
                (w * (bx + bw * 0.22), h * (0.615 + bh)),
            ],
            fill=(20, 24, 32, 210),
        )
        d.line([(w * (bx + bw * 0.45), h * 0.615), (w * (bx + bw * 0.45), h * 0.585)], fill=(20, 24, 32, 190), width=2)
    img = np.asarray(pil, dtype=np.float32) / 255.0
    img = soft_blur(img, 0.8)

    img = vignette(img, 0.42)
    img = grain(img, 0.012)
    save(img, "sunrise.jpg")


# ----------------------------------------------------------------------------
# 3. silicate: a quartz cluster
# ----------------------------------------------------------------------------
def make_gem(w=1200, h=1500):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u, v = xx / w, yy / h
    base = colorize(
        v,
        [
            (0.0, (0.006, 0.015, 0.022)),
            (0.58, (0.010, 0.032, 0.038)),
            (1.0, (0.004, 0.010, 0.014)),
        ],
    )
    # soft bokeh in the dark
    bokeh = np.zeros_like(base)
    for _ in range(26):
        bx, by = random.uniform(0, 1), random.uniform(0, 1)
        r = random.uniform(0.02, 0.10)
        col = random.choice([(0.15, 0.45, 0.40), (0.55, 0.42, 0.16), (0.25, 0.35, 0.55)])
        bokeh += radial(w, h, bx, by, r)[..., None] * np.array(col, np.float32) * random.uniform(0.12, 0.35)
    img = base + bokeh

    # a cluster of tapered prisms, all rising from one base
    base_pt = np.array([0.50, 0.90])
    shards = [
        (-1.30, 0.62, 0.085, (0.03, 0.22, 0.26), (0.55, 0.95, 0.85)),
        (-1.02, 0.72, 0.070, (0.04, 0.18, 0.24), (0.95, 0.78, 0.42)),
        (-1.62, 0.55, 0.060, (0.06, 0.10, 0.22), (0.45, 0.60, 0.95)),
        (-0.82, 0.48, 0.050, (0.10, 0.22, 0.20), (0.85, 0.95, 0.72)),
    ]
    layer = np.zeros((h, w, 4), np.float32)
    for ang, length, width, c0, c1 in shards:
        dx, dy = math.cos(ang), math.sin(ang)
        px, py = -dy, dx
        tip = base_pt + np.array([dx, dy]) * length
        p0 = base_pt * np.array([w, h])
        p1 = tip * np.array([w, h])
        w0 = width * w
        w1 = width * w * 0.18
        # polygon in pixel space
        quad = [
            tuple(p0 + np.array([px, py]) * w0 * 0.5),
            tuple(p1 + np.array([px, py]) * w1 * 0.5),
            tuple(p1 - np.array([px, py]) * w1 * 0.5),
            tuple(p0 - np.array([px, py]) * w0 * 0.5),
        ]
        mask = Image.new("L", (w, h), 0)
        ImageDraw.Draw(mask).polygon(quad, fill=255)
        mask = mask.filter(ImageFilter.GaussianBlur(0.8))
        m = np.asarray(mask, dtype=np.float32)[..., None] / 255.0

        # gradient along the shard
        proj = ((u - base_pt[0]) * dx + (v - base_pt[1]) * dy) / max(length, 1e-5)
        proj = np.clip(proj, 0, 1)
        col = np.array(c0, np.float32)[None, None, :] * (1 - proj[..., None]) + np.array(c1, np.float32)[None, None, :] * proj[..., None]
        # bright edge: distance to the outline is faked with the mask edge
        edge = np.asarray(mask.filter(ImageFilter.GaussianBlur(2.0)), np.float32)[..., None] / 255.0
        edge = np.clip(edge - m * 0.55, 0, 1)
        col = col + edge * np.array([0.8, 1.0, 0.95], np.float32) * 0.55

        a = m * 0.88
        layer[..., :3] = layer[..., :3] * (1 - a) + col * a
        layer[..., 3:] = np.clip(layer[..., 3:] + a, 0, 1)

        # fracture lines inside the shard
        pil = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        d = ImageDraw.Draw(pil, "RGBA")
        for _ in range(7):
            t0 = random.uniform(0.05, 0.55)
            t1 = min(1.0, t0 + random.uniform(0.15, 0.45))
            a0 = base_pt + np.array([dx, dy]) * length * t0
            a1 = base_pt + np.array([dx, dy]) * length * t1
            off = random.uniform(-0.035, 0.035)
            d.line(
                [
                    ((a0[0] + px * off) * w, (a0[1] + py * off) * h),
                    ((a1[0] + px * off * 0.4) * w, (a1[1] + py * off * 0.4) * h),
                ],
                fill=(220, 255, 245, random.randint(20, 55)),
                width=1,
            )
        fr = np.asarray(pil, dtype=np.float32) / 255.0
        layer[..., :3] += fr[..., :3] * fr[..., 3:4] * m

    # chromatic dispersion: shift the shard layer's channels a little
    disp = layer.copy()
    disp[..., 0] = np.roll(layer[..., 0], 3, axis=1)
    disp[..., 2] = np.roll(layer[..., 2], -3, axis=1)
    img = img * (1 - disp[..., 3:4] * 0.92) + disp[..., :3] * 0.95

    # bloom
    img += soft_blur(layer[..., :3] * layer[..., 3:4], 24) * 0.65

    # sparkles at the tips
    for ang, length, width, c0, c1 in shards:
        tip = base_pt + np.array([math.cos(ang), math.sin(ang)]) * length
        add_glow(img, int(tip[0] * w), int(tip[1] * h), random.randint(6, 12), (1.0, 0.94, 0.74), 0.8)

    img = vignette(img, 0.78)
    img = grain(img, 0.015)
    save(img, "gem.jpg")


# ----------------------------------------------------------------------------
# 4. motion plan: trajectories in the dark
# ----------------------------------------------------------------------------
def make_orbit(w=1400, h=1000):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u, v = xx / w, yy / h
    base = colorize(
        v,
        [
            (0.0, (0.010, 0.020, 0.035)),
            (0.55, (0.008, 0.030, 0.050)),
            (1.0, (0.004, 0.010, 0.018)),
        ],
    )
    img = base.copy()

    pil = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(pil, "RGBA")
    rnd = random.Random(7)
    # trajectories
    for i in range(16):
        x0, y0 = rnd.uniform(0.05, 0.95) * w, rnd.uniform(0.05, 0.95) * h
        x3, y3 = rnd.uniform(0.05, 0.95) * w, rnd.uniform(0.05, 0.95) * h
        c1 = (x0 + rnd.uniform(-0.4, 0.4) * w, y0 + rnd.uniform(-0.4, 0.4) * h)
        c2 = (x3 + rnd.uniform(-0.4, 0.4) * w, y3 + rnd.uniform(-0.4, 0.4) * h)
        pts = []
        for t in np.linspace(0, 1, 80):
            x = (1 - t) ** 3 * x0 + 3 * (1 - t) ** 2 * t * c1[0] + 3 * (1 - t) * t ** 2 * c2[0] + t ** 3 * x3
            y = (1 - t) ** 3 * y0 + 3 * (1 - t) ** 2 * t * c1[1] + 3 * (1 - t) * t ** 2 * c2[1] + t ** 3 * y3
            pts.append((x, y))
        col = (70, 220, 200, rnd.randint(30, 110)) if i % 3 else (240, 190, 110, rnd.randint(25, 80))
        d.line(pts, fill=col, width=rnd.choice([1, 1, 2]))
        d.ellipse([pts[0][0] - 2, pts[0][1] - 2, pts[0][0] + 2, pts[0][1] + 2], fill=(220, 255, 245, 160))

    # point cloud: scattered faint dots with depth
    for _ in range(420):
        x, y = rnd.uniform(0, w), rnd.uniform(0, h)
        a = rnd.randint(12, 55)
        r = rnd.choice([0.5, 1, 1.5])
        d.ellipse([x - r, y - r, x + r, y + r], fill=(120, 210, 220, a))

    # robot arm: base, links, joints
    base_pt = (w * 0.16, h * 0.82)
    joints = [
        base_pt,
        (w * 0.28, h * 0.60),
        (w * 0.46, h * 0.48),
        (w * 0.60, h * 0.56),
        (w * 0.66, h * 0.42),
    ]
    for a, b in zip(joints, joints[1:]):
        d.line([a, b], fill=(215, 235, 230, 200), width=7)
        d.line([a, b], fill=(90, 200, 200, 120), width=2)
    for j in joints:
        d.ellipse([j[0] - 9, j[1] - 9, j[0] + 9, j[1] + 9], outline=(230, 245, 240, 220), width=2)
        d.ellipse([j[0] - 3, j[1] - 3, j[0] + 3, j[1] + 3], fill=(240, 200, 120, 230))

    layer = np.asarray(pil, dtype=np.float32) / 255.0
    img = img + soft_blur(layer, 10)[..., :3] * 0.8
    img = img * (1 - layer[..., 3:4]) + layer[..., :3] * layer[..., 3:4]

    # grid
    grid = ((np.abs(((u * 26) % 1) - 0.5) > 0.49) | (np.abs(((v * 26) % 1) - 0.5) > 0.49)).astype(np.float32)
    img += (grid * (1 - v) * 0.018)[..., None]

    img = vignette(img, 0.65)
    img = grain(img, 0.014)
    save(img, "orbit.jpg")


# ----------------------------------------------------------------------------
# 5. the parlour window
# ----------------------------------------------------------------------------
def make_window(w=1200, h=1600):
    # sky panel
    sw, sh = 900, 1200
    yy, xx = np.mgrid[0:sh, 0:sw].astype(np.float32)
    u, v = xx / sw, yy / sh
    n = fbm(sw, sh, 80, 5)
    t = np.clip(0.15 + 0.55 * n + 0.35 * (1 - v), 0, 1)
    sky = colorize(
        t,
        [
            (0.0, (0.010, 0.025, 0.070)),
            (0.35, (0.030, 0.110, 0.230)),
            (0.60, (0.100, 0.300, 0.380)),
            (0.78, (0.450, 0.620, 0.520)),
            (0.90, (0.900, 0.780, 0.480)),
            (1.0, (1.0, 0.900, 0.620)),
        ],
    )
    for _ in range(90):
        add_glow(sky, random.randint(0, sw), random.randint(0, int(sh * 0.7)), random.choice([5, 8, 12, 18]),
                 (1.0, 0.82, 0.45), random.uniform(0.4, 0.95))

    # moon
    add_glow(sky, int(sw * 0.72), int(sh * 0.24), 90, (0.85, 0.90, 1.0), 0.5)
    add_glow(sky, int(sw * 0.72), int(sh * 0.24), 22, (1.0, 0.98, 0.88), 1.0)

    # room
    img = np.zeros((h, w, 3), np.float32)
    yy2, xx2 = np.mgrid[0:h, 0:w].astype(np.float32)
    wall = colorize(
        yy2 / h,
        [
            (0.0, (0.020, 0.022, 0.030)),
            (0.75, (0.030, 0.030, 0.040)),
            (1.0, (0.010, 0.010, 0.016)),
        ],
    )
    img[:] = wall
    # faint wall texture
    img *= (0.85 + 0.3 * fbm(w, h, 60, 3))[..., None]

    # arch mask
    mask = Image.new("L", (w, h), 0)
    dm = ImageDraw.Draw(mask)
    ax0, ax1 = int(w * 0.18), int(w * 0.82)
    ay0, ay1 = int(h * 0.12), int(h * 0.78)
    r = (ax1 - ax0) // 2
    dm.rectangle([ax0, ay0 + r, ax1, ay1], fill=255)
    dm.ellipse([ax0, ay0, ax1, ay0 + 2 * r], fill=255)
    mask_np = np.asarray(mask, dtype=np.float32) / 255.0
    mask_np = np.asarray(Image.fromarray((mask_np * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)),
                         dtype=np.float32) / 255.0

    sky_img = np.asarray(
        Image.fromarray((np.clip(sky, 0, 1) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC),
        dtype=np.float32,
    ) / 255.0
    img = img * (1 - mask_np[..., None]) + sky_img * mask_np[..., None]

    # mullions
    pil = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
    d = ImageDraw.Draw(pil, "RGBA")
    bar = (8, 9, 12, 255)
    d.rectangle([ax0, ay0 + r - 6, ax1, ay0 + r + 6], fill=bar)
    for fx in (0.33, 0.5, 0.67):
        x = int(ax0 + (ax1 - ax0) * fx)
        d.rectangle([x - 5, ay0 + 10, x + 5, ay1], fill=bar)
    for fy in (0.36, 0.56, 0.72):
        y = int(ay0 + (ay1 - ay0) * fy)
        d.rectangle([ax0, y - 5, ax1, y + 5], fill=bar)
    # outer frame
    d.rectangle([ax0 - 10, ay0 - 10, ax1 + 10, ay1 + 4], outline=(10, 11, 14, 255), width=14)
    # sill
    d.rectangle([ax0 - 26, ay1, ax1 + 26, ay1 + 14], fill=(14, 15, 18, 255))

    img = np.asarray(pil, dtype=np.float32) / 255.0

    # light spill on the floor
    spill = Image.new("L", (w, h), 0)
    ds = ImageDraw.Draw(spill)
    ds.polygon([(ax0 + 30, ay1), (ax1 - 30, ay1), (w * 0.94, h), (w * 0.06, h)], fill=70)
    spill = spill.filter(ImageFilter.GaussianBlur(60))
    spill_np = np.asarray(spill, dtype=np.float32)[..., None] / 255.0
    img += spill_np * np.array([0.30, 0.38, 0.45], np.float32) * 0.55

    # window glow
    glow = soft_blur(mask_np[..., None] * sky_img, 40)
    img += glow * 0.25

    img = vignette(img, 0.8)
    img = grain(img, 0.018)
    save(img, "window.jpg")


if __name__ == "__main__":
    # 星夜、日出、坦桑石已换成 Wikimedia Commons 上的原作照片/画作，
    # 不再由脚本生成；这里只保留 About 侧栏的装饰画。
    make_window()
