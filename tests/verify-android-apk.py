"""Verify release/debug package contents against the current production bundle.

A successful check is not a claim about Android runtime behavior.
"""
import argparse
import os
import re
import struct
import subprocess
import zlib
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
RES = ROOT / "android/app/src/main/res"
parser = argparse.ArgumentParser()
parser.add_argument("apk", nargs="?", type=Path,
                    default=ROOT / "android/app/build/outputs/apk/debug/app-debug.apk")
parser.add_argument("--revision", action="store_true")
args = parser.parse_args()
APK = args.apk
assert (DIST / "index.html").is_file(), "Build the production bundle first"
expected = {
    "assets/public/" + p.relative_to(DIST).as_posix(): p
    for p in DIST.rglob("*") if p.is_file()
}
assert len([p for p in expected if p.endswith(".png")]) == 2, "Original diagrams missing"
assert len([p for p in expected if p.endswith(".webp")]) == (226 if args.revision else 32), "Photographs missing"
icons = ("patate_kiss_foreground", "patate_kiss_legacy")
# AAPT may rename and recompress drawables in release. Resolve actual resource
# table names, then compare decoded RGBA pixels (not compression/metadata).
aapt2 = Path(os.environ["ANDROID_HOME"]) / "build-tools/36.0.0/aapt2"
resources = subprocess.check_output([aapt2, "dump", "resources", APK], text=True)
def icon_path(name):
    match = re.search(r"resource 0x[0-9a-f]+ drawable/" + re.escape(name) +
                      r"\s*\n\s*\(xxxhdpi\) \(file\) (\S+) type=PNG", resources)
    assert match, f"Missing actual icon drawable: {name}"
    return match.group(1)

def rgba(png):
    assert png[:8] == b"\x89PNG\r\n\x1a\n"
    w, h, depth, typ, compression, filt, interlace = struct.unpack(">IIBBBBB", png[16:29])
    assert (depth, typ, compression, filt, interlace) == (8, 6, 0, 0, 0)
    assert 0 < w <= 432 and 0 < h <= 432
    off, blocks = 8, []
    while off < len(png):
        size = struct.unpack_from(">I", png, off)[0]
        chunk = png[off+4:off+8]
        if chunk == b"IDAT":
            blocks.append(png[off+8:off+8+size])
        off += 12 + size
        if chunk == b"IEND":
            break
    stride = w*4
    raw = zlib.decompress(b"".join(blocks))
    assert len(raw) == h*(stride+1)
    prev, out = bytearray(stride), bytearray()
    for y in range(h):
        start = y*(stride+1)
        mode = raw[start]
        row = bytearray(raw[start+1:start+1+stride])
        assert mode <= 4
        for x in range(stride):
            a = row[x-4] if x >= 4 else 0
            b = prev[x]
            c = prev[x-4] if x >= 4 else 0
            if mode == 1: predictor = a
            elif mode == 2: predictor = b
            elif mode == 3: predictor = (a+b)//2
            elif mode == 4:
                p = a+b-c
                pa, pb, pc = abs(p-a), abs(p-b), abs(p-c)
                predictor = a if pa <= pb and pa <= pc else b if pb <= pc else c
            else: predictor = 0
            row[x] = (row[x]+predictor)&255
        prev = row
        # RGB beneath a zero-alpha pixel cannot affect the displayed image.
        normalized = bytearray(row)
        for x in range(0,stride,4):
            if normalized[x+3] == 0:
                normalized[x:x+3] = b"\0\0\0"
        out.extend(normalized)
    return w, h, bytes(out)

with ZipFile(APK) as archive:
    names = archive.namelist()
    assert len(names) == len(set(names)), "Duplicate archive paths"
    for path, file in expected.items():
        assert archive.read(path) == file.read_bytes(), f"Packaged content differs: {path}"
    for icon in icons:
        original = (RES / "drawable-xxxhdpi" / (icon + ".png")).read_bytes()
        packed = archive.read(icon_path(icon))
        assert rgba(packed) == rgba(original), f"Packaged icon pixels differ: {icon}"
    unexpected = {
        n for n in names if n.startswith("assets/public/") and not n.endswith("/")
    } - expected.keys() - {"assets/public/cordova.js", "assets/public/cordova_plugins.js"}
    assert not unexpected, f"Unexpected packaged web assets: {unexpected}"
    assert not any(
        "fixture" in n.lower() or n.lower().endswith((".db", ".sqlite", ".keystore", ".jks", ".p12", ".pem", ".key"))
        for n in names
    ), "Test data, database or key material packaged"
print(f"PASS: {len(expected)} byte-identical production files and {len(icons)} pixel-identical icon layers in {APK.name} ({APK.stat().st_size} bytes)")
