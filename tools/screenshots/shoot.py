"""Render the documentation screenshots of every card (docs/images/cards/*.png).

    pip install playwright pillow && playwright install chromium
    python3 tools/screenshots/shoot.py            # both languages
    python3 tools/screenshots/shoot.py sv         # Swedish only

Serves the cards from custom_components/trafikverket_map/www with the demo data in
demo.js, renders each card in headless Chromium and saves it as a 256-colour PNG.
MDI icons are fetched once from github.com/Templarian/MaterialDesign-SVG into
tools/screenshots/.mdi (not committed). The map card is shot without background
tiles unless the browser can reach tile.openstreetmap.org.
Set CHROME=/path/to/chrome to use an installed Chrome instead of Playwright's.
"""
import asyncio, functools, http.server, json, os, re, sys, threading, urllib.parse, urllib.request
from pathlib import Path

from PIL import Image
from playwright.async_api import async_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
WWW = ROOT / "custom_components" / "trafikverket_map" / "www"
MDI = HERE / ".mdi"
OUT = ROOT / "docs" / "images" / "cards"
PORT = 8766
MDI_URL = "https://raw.githubusercontent.com/Templarian/MaterialDesign-SVG/master/svg/{}.svg"

SHOTS = [  # name, card, config, width, action
  # map-card.jpg is a real screenshot (with the background map) – not rendered here.
  ("map-card-legend", "map-card", {"height": 420}, 640, "map-legend"),
  ("road-card", "road-card", {}, 420, None),
  ("traffic-card", "traffic-card", {"hours": 3}, 460, None),
  ("site-card", "site-card", {"site_id": 1703}, 420, None),
  ("sites-card", "sites-card", {"limit": 6}, 520, None),
  ("road-watch-card", "road-watch-card", {"road": "E4", "title": "E4 Stockholm – Uppsala", "alerts": ["accident", "queue", "slippery"]}, 480, None),
  ("road-watch-card-pick", "road-watch-card", {}, 480, None),
  ("details-flow", "sites-card", {"limit": 6}, 520, "dialog-flow"),
  ("details-event", "sites-card", {"limit": 6}, 520, "dialog-event"),
]


def fetch_icons() -> None:
    MDI.mkdir(exist_ok=True)
    names = set()
    for f in WWW.glob("*.js"):
        names |= set(re.findall(r"mdi:([a-z0-9-]+)", f.read_text(encoding="utf-8")))
    for n in sorted(names):
        target = MDI / f"{n}.svg"
        if target.exists():
            continue
        try:
            target.write_bytes(urllib.request.urlopen(MDI_URL.format(n), timeout=15).read())
        except Exception as err:  # noqa: BLE001
            print(f"icon mdi:{n} not found ({err})")


class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        path = urllib.parse.urlparse(path).path
        for prefix, base in (("/trafikverket_map/", WWW), ("/mdi/", MDI)):
            if path.startswith(prefix):
                return str(base / path[len(prefix):])
        return str(HERE / path.lstrip("/"))

    def log_message(self, *args):
        pass


async def main(langs):
    fetch_icons()
    OUT.mkdir(parents=True, exist_ok=True)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    async with async_playwright() as p:
        kw = {"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}
        b = await p.chromium.launch(args=["--no-proxy-server"], **kw)
        for lang in langs:
            for name, card, cfg, w, action in SHOTS:
                pg = await b.new_page(viewport={"width": w + 32, "height": 1000}, device_scale_factor=2)
                errs = []
                pg.on("pageerror", lambda e: errs.append(str(e)))
                url = f"http://127.0.0.1:{PORT}/demo.html?" + urllib.parse.urlencode(
                    {"card": card, "cfg": json.dumps(cfg), "lang": lang, "w": w})
                await pg.goto(url)
                await pg.wait_for_function("window.cardReady === true")
                await pg.wait_for_timeout(1800)
                el = pg.locator(f"trafikverket-{card}")
                if action in ("map", "map-legend"):
                    await pg.evaluate("""() => { const r = document.querySelector('trafikverket-map-card').shadowRoot;
                      const s = document.createElement('style'); s.textContent = '.leaflet-container{background:#e4e9ec !important}'; r.appendChild(s); }""")
                    if action == "map":  # legend collapsed
                        await pg.evaluate("document.querySelector('trafikverket-map-card').shadowRoot.querySelector('.lh')"
                                          ".dispatchEvent(new MouseEvent('click', {bubbles: true}))")
                    await pg.wait_for_timeout(400)
                if action and action.startswith("dialog"):
                    pick = "demoItems[0]" if action == "dialog-flow" else \
                        "demoItems.find(i => i.attributes.message_type === 'Vägarbete')"
                    await pg.evaluate(f"tvPointDialog.open(hass, {pick}, document.body)")
                    await pg.wait_for_timeout(700)
                    el = pg.locator(".tvpd")
                raw = OUT / f"{name}.{lang}.raw.png"
                await el.screenshot(path=str(raw))
                Image.open(raw).convert("RGB").quantize(
                    colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(OUT / f"{name}.{lang}.png")
                raw.unlink()
                print(f"{name}.{lang}.png" + (f"  ERRORS: {errs}" if errs else ""))
                await pg.close()
        await b.close()
    server.shutdown()


if __name__ == "__main__":
    asyncio.run(main(sys.argv[1:] or ["sv", "en"]))
