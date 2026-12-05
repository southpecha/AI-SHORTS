#!/usr/bin/env python3
"""Контактный лист из MP4 + статистика яркости/насыщенности по кадрам.

Зависимости: только ffmpeg/ffprobe (системные или из node_modules/@remotion/compositor-*).
Pillow не нужен: PNG собирается вручную.

Пример:
    python3 qa_frames.py out/video.mp4 --fps 5 --cols 6 --width 300 --out checks/sheet.png
"""
import argparse
import json
import os
import shutil
import struct
import subprocess
import sys
import zlib

COMPOSITOR_GLOB = "node_modules/@remotion/compositor-linux-x64-gnu"


def find_tool(name: str) -> tuple[str, dict]:
    env = dict(os.environ)
    found = shutil.which(name)
    if found:
        return found, env
    if name == "ffmpeg":
        try:
            import imageio_ffmpeg  # полноценный ffmpeg с rawvideo и фильтрами
            return imageio_ffmpeg.get_ffmpeg_exe(), env
        except Exception:
            pass
        import glob
        for pattern in (
            os.path.expanduser("~/.local/lib/python*/site-packages/imageio_ffmpeg/binaries/ffmpeg-*"),
            os.path.join(sys.prefix, "lib", "python*", "site-packages", "imageio_ffmpeg", "binaries", "ffmpeg-*"),
        ):
            hits = sorted(glob.glob(pattern))
            if hits:
                return hits[-1], env
    root = os.getcwd()
    for base in (root, os.path.dirname(os.path.abspath(__file__))):
        cand = os.path.join(base, COMPOSITOR_GLOB, name)
        if os.path.exists(cand):
            lib = os.path.dirname(cand)
            env["LD_LIBRARY_PATH"] = lib + (":" + env["LD_LIBRARY_PATH"] if env.get("LD_LIBRARY_PATH") else "")
            return cand, env
    sys.exit(f"не найден {name}: установи ffmpeg или запусти из папки проекта Remotion")


def probe(path: str) -> tuple[int, int, float]:
    ffprobe, env = find_tool("ffprobe")
    out = subprocess.run(
        [ffprobe, "-v", "error", "-select_streams", "v:0",
         "-show_entries", "stream=width,height:format=duration", "-of", "json", path],
        capture_output=True, text=True, env=env, check=True,
    ).stdout
    data = json.loads(out)
    st = data["streams"][0]
    return int(st["width"]), int(st["height"]), float(data["format"]["duration"])


def write_png(path: str, width: int, height: int, rgb: bytearray) -> None:
    def chunk(tag: bytes, payload: bytes) -> bytes:
        return (struct.pack(">I", len(payload)) + tag + payload
                + struct.pack(">I", zlib.crc32(tag + payload) & 0xFFFFFFFF))

    raw = bytearray()
    stride = width * 3
    for y in range(height):
        raw.append(0)
        raw += rgb[y * stride:(y + 1) * stride]
    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(bytes(raw), 6))
    png += chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--fps", type=float, default=4.0, help="кадров в секунду для выборки")
    ap.add_argument("--cols", type=int, default=6)
    ap.add_argument("--width", type=int, default=300, help="ширина одной миниатюры")
    ap.add_argument("--gap", type=int, default=4)
    ap.add_argument("--out", default="checks/sheet.png")
    args = ap.parse_args()

    w, h, dur = probe(args.video)
    ffmpeg, env = find_tool("ffmpeg")
    th = max(2, int(round(args.width * h / w)))
    tw = args.width

    proc = subprocess.Popen(
        [ffmpeg, "-nostdin", "-loglevel", "error", "-i", args.video, "-r", str(args.fps),
         "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        stdout=subprocess.PIPE, env=env,
    )
    frame_bytes = w * h * 3
    frames: list[bytearray] = []
    stats: list[tuple[float, float]] = []
    luma: list[list[int]] = []
    while True:
        buf = proc.stdout.read(frame_bytes)
        if not buf or len(buf) < frame_bytes:
            break
        thumb = bytearray(tw * th * 3)
        lum_sum = 0.0
        sat_sum = 0.0
        vals: list[int] = []
        for ty in range(th):
            sy = min(h - 1, int(ty * h / th))
            row = sy * w * 3
            for tx in range(tw):
                sx = min(w - 1, int(tx * w / tw))
                i = row + sx * 3
                r, g, b = buf[i], buf[i + 1], buf[i + 2]
                j = (ty * tw + tx) * 3
                thumb[j], thumb[j + 1], thumb[j + 2] = r, g, b
                mx, mn = max(r, g, b), min(r, g, b)
                y = int(0.299 * r + 0.587 * g + 0.114 * b)
                lum_sum += y
                vals.append(y)
                sat_sum += 0 if mx == 0 else (mx - mn) / mx
        n = tw * th
        stats.append((lum_sum / n, sat_sum / n))
        luma.append(vals)
        frames.append(thumb)
    proc.stdout.close()
    proc.wait()

    if not frames:
        sys.exit("кадры не извлечены — проверь файл и ffmpeg")

    rows = (len(frames) + args.cols - 1) // args.cols
    sheet_w = args.cols * tw + (args.cols + 1) * args.gap
    sheet_h = rows * th + (rows + 1) * args.gap
    sheet = bytearray(b"\x12\x14\x1c" * (sheet_w * sheet_h))
    for idx, thumb in enumerate(frames):
        r, c = divmod(idx, args.cols)
        ox = args.gap + c * (tw + args.gap)
        oy = args.gap + r * (th + args.gap)
        for y in range(th):
            src = y * tw * 3
            dst = ((oy + y) * sheet_w + ox) * 3
            sheet[dst:dst + tw * 3] = thumb[src:src + tw * 3]

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    write_png(args.out, sheet_w, sheet_h, sheet)

    print(f"{args.video}: {w}x{h}, {dur:.3f} c, кадров в листе: {len(frames)}")
    print(f"лист: {args.out} ({sheet_w}x{sheet_h})")
    step = 1.0 / args.fps

    def pct(vals: list[int], q: float) -> int:
        return vals[min(len(vals) - 1, int(len(vals) * q))]

    p99 = [pct(sorted(v), 0.99) for v in luma]
    p95 = [pct(sorted(v), 0.95) for v in luma]
    p05 = [pct(sorted(v), 0.05) for v in luma]
    contrast = [a - b for a, b in zip(p95, p05)]
    blown = [i for i, v in enumerate(p99) if v > 253]
    no_light = [i for i, v in enumerate(p99) if v < 200]
    no_shadow = [i for i, v in enumerate(p05) if v > 70]
    flat = [i for i, c in enumerate(contrast) if c < 90]
    grey = [i for i, (_, s) in enumerate(stats) if s < 0.16]
    print(f"средняя яркость: {sum(l for l, _ in stats) / len(stats):.1f}/255, "
          f"средняя насыщенность: {sum(s for _, s in stats) / len(stats):.3f}, "
          f"средний контраст p95-p05: {sum(contrast) / len(contrast):.0f}")
    print(f"средний свет p99: {sum(p99) / len(p99):.0f}/255")
    for label, idx, hint in (
        ("нет светов (p99<200)", no_light, "добавить тёплый источник/блик"),
        ("нет глубоких теней (p05>70)", no_shadow, "добавить холодную тень"),
        ("низкий контраст (<90)", flat, "усилить светотень"),
        ("бледные/серые (S<0.16)", grey, "поднять насыщенность акцентов"),
        ("пересвет (p99>253)", blown, "убрать клиппинг"),
    ):
        if idx:
            print(f"ВНИМАНИЕ {label}: {len(idx)} кадров — {[round(i * step, 2) for i in idx[:12]]} c ({hint})")
    if not (no_light or no_shadow or flat or grey or blown):
        print("яркость/контраст/насыщенность в норме: в каждом кадре есть свет и тень")


if __name__ == "__main__":
    main()
