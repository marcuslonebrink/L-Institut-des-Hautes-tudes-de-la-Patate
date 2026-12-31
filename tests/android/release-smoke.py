"""Non-debuggable APK smoke on a disposable Android 35 AVD.

Use only real Android accessible UI nodes and tap/scroll, never WebView CDP,
run-as DB access, injected code or web test bridge in the release build.
"""
import json
import os
import re
import subprocess
import time
import xml.etree.ElementTree as ET
from pathlib import Path

assert os.environ.get("GITHUB_ACTIONS") == "true"
assert os.environ.get("RUNNER_ENVIRONMENT") == "github-hosted"
assert os.environ.get("PATATE_DISPOSABLE_EMULATOR") == "1"
serial = os.environ.get("ANDROID_SERIAL", "")
assert re.fullmatch(r"emulator-\d+", serial)
app = "se.institutpatate.app"
revision = os.environ.get("PATATE_REVISION_SMOKE") == "1"
start_count = 76 if revision else 74
concept_count = 220 if revision else 76
content_version = "0.9.9" if revision else "0.3.0"
version_code = 10 if revision else 9
remote_dump = "/data/local/tmp/patate-release-window.xml"

def adb(*args, check=True):
    return subprocess.run(["adb", "-s", serial, *args], check=check,
                          text=True, capture_output=True, timeout=40)

def shell(*args):
    return adb("shell", *args).stdout.strip()

def offline():
    assert shell("settings", "get", "global", "airplane_mode_on") == "1"
    assert shell("settings", "get", "global", "wifi_on") == "0"
    default = re.search(r"Active default network:\s*(\S+)", shell("dumpsys", "connectivity"), re.I)
    assert default and default.group(1).lower() in {"none", "null"}

assert shell("getprop", "ro.kernel.qemu") == "1"
offline()
assert re.search(rf"versionCode={version_code}\b", shell("dumpsys", "package", app))
# A production-shaped test APK must deny shell app-UID access.
denied = adb("shell", "run-as", app, "id", check=False)
assert denied.returncode != 0 and "not debuggable" in (denied.stderr + denied.stdout).lower()
# A generous viewport makes native accessible nodes easier to inspect while
# the prior 3C flow has independently stressed a smaller phone viewport.
shell("wm", "size", "1080x3000")
shell("wm", "density", "320")

def launch():
    shell("am", "start", "-W", "-n", app + "/.MainActivity")

def dump():
    shell("uiautomator", "dump", remote_dump)
    xml = shell("cat", remote_dump)
    return list(ET.fromstring(xml).iter("node"))

def labels(node):
    return {node.get("text", "").strip(), node.get("content-desc", "").strip()} - {""}

def bounds(node):
    b = re.fullmatch(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", node.get("bounds", ""))
    if not b:
        return None
    x1, y1, x2, y2 = map(int, b.groups())
    return ((x1+x2)//2, (y1+y2)//2) if x2 > x1 and y2 > y1 else None

def click(node):
    xy = bounds(node)
    assert xy, "Invalid accessible node bounds"
    shell("input", "tap", *map(str, xy))
    time.sleep(.4)

def swipe(direction):
    start, end = (2400, 710) if direction == "down" else (710, 2400)
    shell("input", "swipe", "540", str(start), "540", str(end), "400")
    time.sleep(.4)

def find(predicate, name, scroll=None):
    observed = set()
    for _ in range(8):
        try:
            nodes = dump()
            observed.update(v for n in nodes for v in labels(n))
            for n in nodes:
                if bounds(n) and predicate(n):
                    return n
        except (ET.ParseError, subprocess.SubprocessError):
            pass
        if scroll:
            swipe(scroll)
        else:
            time.sleep(.7)
    # Logs contain only labels from the disposable synthetic test app.
    raise AssertionError(f"Native UI node not found: {name}; visible labels: {sorted(observed)[:35]}")

def exact(text, *, scroll=None, enabled=False):
    return find(lambda n: text in labels(n) and (not enabled or n.get("enabled") == "true"),
                text, scroll)

def history(count):
    exact("Besvarade frågor", scroll="down")
    exact(str(count), scroll="down")

launch()
exact("Fortsätt träna", enabled=True)
history(start_count)
# The library is visible in the real non-debuggable app. Only the user's
# deliberate taps drive it; there is no CDP or storage access.
click(find(lambda n: n.get("enabled") == "true" and any(v.strip(" ›‹")=="Bibliotek" for v in labels(n)),
           "open library", "up"))
find(lambda n: f"{concept_count} begrepp" in labels(n), "offline library count")
shell("input", "keyevent", "4")
exact("Fortsätt träna", enabled=True)
history(start_count)
print("PASS: non-debuggable release opens offline library via native tap and returns with unchanged answer count.")
# Open progression from the native accessibility UI and return without writing.
click(find(lambda n: n.get("enabled") == "true" and any(v.strip(" ›‹")=="Visa min progression" for v in labels(n)),
           "open progression", "up"))
exact("Mina studier")
exact("Besvarade frågor totalt", scroll="down")
exact(str(start_count), scroll="down")
shell("input", "keyevent", "4")
exact("Fortsätt träna", enabled=True)
history(start_count)
print("PASS: non-debuggable release opens offline progression via native tap with unchanged answer count.")
# Scroll back and enter a real new question, without WebView debug support.
click(exact("Fortsätt träna", scroll="up", enabled=True))
pack = json.loads((Path(__file__).resolve().parents[2] /
                   f"content/candidates/gastronomy-core-{content_version}/pack.json").read_text())
options = {o["text"] for q in pack["questions"] for o in q["options"]}
radio = find(lambda n: n.get("enabled") == "true" and
             (n.get("class") == "android.widget.RadioButton" or bool(labels(n) & options)),
             "answer option", "down")
click(radio)
# Native Back must open the confirmation rather than discard the selected
# choice. Continue by a real native tap and submit exactly once.
shell("input", "keyevent", "4")
exact("Avsluta passet?")
click(exact("Fortsätt passet", enabled=True))
click(exact("Bekräfta svar", scroll="down", enabled=True))
exact("Svaret är sparat.", scroll="down")
shell("am", "force-stop", app)
launch()
exact("Fortsätt träna", enabled=True)
history(start_count+1)
offline()
shell("am", "force-stop", app)
shell("rm", "-f", remote_dump)
print(f"PASS: non-debuggable release replacement, native accessibility/tap study flow, {start_count} prior answers and {start_count+1} after new answer + restart while offline.")
