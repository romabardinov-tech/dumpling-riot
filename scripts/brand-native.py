"""Apply existing Dumpling Riot art to freshly generated Capacitor projects."""
import argparse
import json
import plistlib
import xml.etree.ElementTree as ET
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
BG = (23, 24, 24)
SOURCE = ROOT / "icon-v38-512.png"
art = Image.open(SOURCE).convert("RGBA")
assert art.size == (512, 512), "Unexpected source icon size"
NS = "http://schemas.android.com/apk/res/android"
ET.register_namespace("android", NS)

def icon(size, round_icon=False, foreground=False):
    w, h = size
    canvas = Image.new("RGBA", size, (0, 0, 0, 0) if foreground else (*BG, 255))
    side = max(1, round(min(w, h) * (.60 if foreground else 1)))
    layer = art.resize((side, side), Image.Resampling.LANCZOS)
    canvas.alpha_composite(layer, ((w-side)//2, (h-side)//2))
    if round_icon:
        mask = Image.new("L", size)
        ImageDraw.Draw(mask).ellipse((0, 0, w-1, h-1), fill=255)
        canvas.putalpha(mask)
    return canvas if foreground or round_icon else canvas.convert("RGB")

def splash(size):
    w, h = size
    canvas = Image.new("RGB", size, BG)
    side = max(1, round(min(w, h) * .22))
    layer = icon((side, side))
    canvas.paste(layer, ((w-side)//2, (h-side)//2))
    return canvas

def replace_png(path, renderer):
    with Image.open(path) as old:
        size = old.size
    renderer(size).save(path, optimize=True)
    with Image.open(path) as new:
        assert new.size == size
    return path

def write_xml(tree, path):
    ET.indent(tree, space="    ")
    tree.write(path, encoding="utf-8", xml_declaration=True)

def android():
    main = ROOT / "android/app/src/main"
    res = main / "res"
    for name, opts in (("ic_launcher.png", {}), ("ic_launcher_round.png", {"round_icon": True}),
                       ("ic_launcher_foreground.png", {"foreground": True})):
        paths = sorted(res.glob("mipmap-*/" + name))
        assert len(paths) >= 5, f"Missing launcher density files: {name}"
        for p in paths:
            replace_png(p, lambda size: icon(size, **opts))
    color_path = res / "values/ic_launcher_background.xml"
    tree = ET.parse(color_path)
    color = tree.find("./color[@name='ic_launcher_background']")
    assert color is not None
    color.text = "#171818"
    write_xml(tree, color_path)
    splashes = sorted(res.glob("drawable*/splash.png"))
    assert splashes, "Missing Android splash template"
    for p in splashes:
        replace_png(p, splash)
    styles_path = res / "values/styles.xml"
    styles = ET.parse(styles_path)
    launch = styles.find("./style[@name='AppTheme.NoActionBarLaunch']")
    assert launch is not None
    for name, value in (("windowSplashScreenBackground", "#171818"), ("windowSplashScreenAnimatedIcon", "@mipmap/ic_launcher")):
        item = launch.find(f"./item[@name='{name}']")
        if item is None:
            item = ET.SubElement(launch, "item", {"name": name})
        item.text = value
    write_xml(styles, styles_path)
    manifest = main / "AndroidManifest.xml"
    tree = ET.parse(manifest)
    activity = tree.find(f"./application/activity[@{{{NS}}}name='.MainActivity']")
    assert activity is not None
    activity.set(f"{{{NS}}}screenOrientation", "sensorLandscape")
    write_xml(tree, manifest)
    print(f"Android branded launcher density assets, {len(splashes)} splash files, landscape preference")

def ios():
    app = ROOT / "ios/App/App"
    catalog = app / "Assets.xcassets"
    for folder, render in (("AppIcon.appiconset", icon), ("Splash.imageset", splash)):
        directory = catalog / folder
        meta = json.loads((directory / "Contents.json").read_text())
        paths = [directory / image["filename"] for image in meta["images"] if "filename" in image]
        assert paths, f"Empty asset catalog: {folder}"
        for p in paths:
            replace_png(p, render)
            with Image.open(p) as img:
                assert img.mode == "RGB", f"Unexpected alpha channel: {p.name}"
                if folder == "AppIcon.appiconset":
                    assert img.size == (1024, 1024), "Unexpected iOS master icon size"
    plist_path = app / "Info.plist"
    with plist_path.open("rb") as f:
        info = plistlib.load(f)
    info["CFBundleDisplayName"] = "Dumpling Riot"
    info["UISupportedInterfaceOrientations"] = ["UIInterfaceOrientationLandscapeLeft", "UIInterfaceOrientationLandscapeRight"]
    # Keep the existing iPad orientation list for multitasking and larger screens.
    with plist_path.open("wb") as f:
        plistlib.dump(info, f, sort_keys=False)
    print("iOS opaque 1024 icon, branded splash, iPhone landscape preference")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("platform", choices=("android", "ios"))
    args = parser.parse_args()
    {"android": android, "ios": ios}[args.platform]()
