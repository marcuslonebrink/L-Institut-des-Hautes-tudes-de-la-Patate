"""Verify release/debug package contents against the current production bundle.

A successful check is not a claim about Android runtime behavior.
"""
import argparse
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
RES = ROOT / "android/app/src/main/res"
parser = argparse.ArgumentParser()
parser.add_argument("apk", nargs="?", type=Path,
                    default=ROOT / "android/app/build/outputs/apk/debug/app-debug.apk")
args = parser.parse_args()
APK = args.apk
assert (DIST / "index.html").is_file(), "Build the production bundle first"
expected = {
    "assets/public/" + p.relative_to(DIST).as_posix(): p
    for p in DIST.rglob("*") if p.is_file()
}
assert len([p for p in expected if p.endswith(".png")]) >= 2, "Pilot images missing"
icon_layers = {
    "res/drawable-xxxhdpi-v4/" + f: RES / "drawable-xxxhdpi" / f
    for f in ("patate_kiss_foreground.png", "patate_kiss_legacy.png")
}
with ZipFile(APK) as archive:
    names = archive.namelist()
    assert len(names) == len(set(names)), "Duplicate archive paths"
    for path, file in (expected | icon_layers).items():
        assert archive.read(path) == file.read_bytes(), f"Packaged content differs: {path}"
    unexpected = {
        n for n in names if n.startswith("assets/public/") and not n.endswith("/")
    } - expected.keys() - {"assets/public/cordova.js", "assets/public/cordova_plugins.js"}
    assert not unexpected, f"Unexpected packaged web assets: {unexpected}"
    assert not any(
        "fixture" in n.lower() or n.lower().endswith((".db", ".sqlite", ".keystore", ".jks", ".p12", ".pem", ".key"))
        for n in names
    ), "Test data, database or key material packaged"
print(f"PASS: {len(expected)} production files and {len(icon_layers)} launcher layers byte-identical in {APK.name} ({APK.stat().st_size} bytes)")
