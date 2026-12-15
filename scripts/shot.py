import asyncio, sys
from playwright.async_api import async_playwright

async def main():
    url = sys.argv[1]; out = sys.argv[2]; wait = float(sys.argv[3]) if len(sys.argv) > 3 else 8
    w = int(sys.argv[4]) if len(sys.argv) > 4 else 960; h = int(sys.argv[5]) if len(sys.argv) > 5 else 540
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/pw-browsers/chromium_headless_shell-1255/chrome-headless-shell-linux-arm64/chrome-headless-shell", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        pg = await b.new_page(viewport={"width": w, "height": h})
        errs = []
        pg.on("console", lambda m: errs.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
        pg.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))
        await pg.goto(url, timeout=120000)
        await pg.wait_for_timeout(wait * 1000)
        fps = await pg.evaluate("""() => new Promise(r => { let n=0; const s=performance.now(); function f(){ n++; if(performance.now()-s<3000) requestAnimationFrame(f); else r(n/3);} requestAnimationFrame(f); })""")
        await pg.screenshot(path=out, timeout=120000)
        print("fps(swiftshader)", fps)
        for e in errs[:20]: print(e)
        await b.close()

asyncio.run(main())
