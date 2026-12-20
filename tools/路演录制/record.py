# 录游戏：一帧帧往前走（每帧 2 个逻辑步 = 30 帧/秒），把画布存成 JPEG 直接交给 ffmpeg；最后存声音记录。
import asyncio, json, sys, base64, subprocess, time
from playwright.async_api import async_playwright
URL, OUT, MODE, W, H = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
TAIL = 4.0
PATCH = open(__import__('os').path.join(__import__('os').path.dirname(__file__), 'patch_human.js')).read()
async def main():
    ff = subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-',
                           '-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p',OUT], stdin=subprocess.PIPE)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--mute-audio'])
        pg = await b.new_page(viewport={'width':W,'height':H}, device_scale_factor=1)
        await pg.goto(URL)
        await pg.wait_for_function('typeof Game!=="undefined" && Game.screen')
        if MODE == 'human':
            await pg.evaluate(PATCH, 3.5)
        else:
            await pg.evaluate('()=>{Game.frozen=true; window.__soundLog = window.__soundLog || [];}')
        start_tick = await pg.evaluate('Input.tick')
        n = 0; t0 = time.time(); tail = None; marks = []; last = None
        while True:
            r = await pg.evaluate('''()=>{Game.advance(2); return [Game.canvas.toDataURL("image/jpeg",0.9), !!(Autotest.done||window.__demoDone), Flow.name||Flow.mode, Input.tick]}''')
            ff.stdin.write(base64.b64decode(r[0].split(',',1)[1])); n += 1
            if r[2] != last: marks.append([round(n/30,2), r[2]]); last = r[2]
            if r[1] and tail is None: tail = n + int(TAIL*30)
            if tail is not None and n >= tail: break
            if n % 900 == 0: print(OUT, 'video sec', n//30, 'wall', round(time.time()-t0), flush=True)
            if n > 30*60*35: break
        log = await pg.evaluate('window.__soundLog || []')
        errs = await pg.evaluate('Game.errors')
        json.dump({'start_tick': start_tick, 'frames': n, 'log': log, 'marks': marks, 'errors': errs}, open(OUT + '.json','w'), ensure_ascii=False)
        await b.close()
    ff.stdin.close(); ff.wait()
    print('DONE', OUT, 'frames', n, 'sec', n/30, 'errors', len(errs), 'wall', round(time.time()-t0))
asyncio.run(main())
