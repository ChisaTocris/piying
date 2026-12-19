/* Batches 2 and 3. Loaded only by the standalone preview. */
const SolNight = (() => {
  const scene = Scenes.get('night');
  const stations = [1240, 2030, 2425];
  const aimAt = s => s.x0 + 92;
  const keys = ['KeyA', 'KeyD', 'KeyF'];
  const outfit = (actor, def) => {
    actor.def = def;
    actor.inst = Puppet.create(def);
    actor._mo = null;
  };

  const audio = {
    bowstring(v) {
      Sound.tone('triangle', 460, 108, 0.2 * v, 0.15);
      Sound.rush({type:'bandpass', q:1.4, f:[[0,2400],[0.1,800]], g:[[0,0.14*v],[0.1,0]]});
    },
    arrowHit(v) {
      Sound.tone('triangle', 280, 98, 0.21 * v, 0.11);
      Sound.rush({type:'lowpass', q:1, f:[[0,1200],[0.08,550]], g:[[0,0.18*v],[0.08,0]]});
    },
    arrowMiss(v) {
      Sound.tone('triangle', 1080, 510, 0.14 * v, 0.15);
      Sound.rush({type:'bandpass', q:1.3, f:[[0,3600],[0.09,1600]], g:[[0,0.12*v],[0.09,0]]});
    },
    hooves(v) {
      for (const at of [0, 0.09]) Sound.note({wave:'triangle', f:[[0,185],[0.08,58]], g:[[0,0.19*v],[0.085,0]], at});
    },
    volley(v) { Sound.gun(v); },
  };
  function cue(name, volume) {
    const gain = Sound.out?.gain.value ?? Sound.volume;
    Sfx._log('play', name, Sound.volume ? Math.min(1, volume * gain) : 0, false);
    if (Sound.volume > 0 && Sound.ready()) audio[name](volume);
  }

  const stationDraw = SET.waterStation;
  SET.waterStation = function(ctx, light) {
    if (Flow.name !== 'night') return stationDraw.call(this, ctx, light);
    const x = Stage.P.well.x;
    try {
      for (const position of stations) {
        Stage.P.well.x = position;
        stationDraw.call(this, ctx, light);
      }
    } finally { Stage.P.well.x = x; }
  };

  const start = scene.start;
  scene.start = function() {
    start.call(this);
    this.solSegment = 0;
    this.solShots = []; this.solMarks = []; this.solHits = []; this.solFallenRiders = [];
    this.solArrowIndex = [0, 0]; this.solVolley = -1; this.solHoof = 0;
    this.solHelpCount = 0; this.solBot = null;
    this.solLuoMoved = false;
    this.archers.forEach(({a}, i) => { outfit(a, SolCast.archer); a.carry = 'gong'; a.x = i ? 1315 : 1110; });
    this.laojun.x = 1520;
    this.helpers.forEach((h, i) => {
      outfit(h.a, i ? SolCast.child : SolCast.elder);
      h.a.x = i ? 2295 : 1895;
      h.a.carry = 'tong'; h.a.face(1); h.helped = false; h.cool = 5;
    });
    this.group.forEach((a, i) => {
      outfit(a, i >= 4 ? SolCast.enemy : SolCast.rider);
      a.solHome = a.x;
    });
    this.group[5].carry = 'gong';
    this.solWorldWidth = Stage.WORLD;
    Stage.WORLD = 3100; SET._brick = null;
    Stage.cam.bias = 170;
  };
  const dress = scene.dress;
  scene.dress = function(e, opt) { dress.call(this, e, opt); outfit(e.a, SolCast.enemy); };

  const end = scene.end;
  scene.end = function() {
    Flow.player.carry = null;
    Stage.WORLD = this.solWorldWidth; SET._brick = null;
    for (const code of keys) Input.simulate(code, false);
    end.call(this);
  };

  scene.play = function(dt) {
    const me = Flow.player, i = this.solSegment, s = this.segs[i];
    if (this.tong) me.carry = 'tong';
    if (this.pouring > 0) {
      this.pouring -= dt;
      if (this.pouring <= 0) { Flow.control = true; me.act = 'stand'; }
      return;
    }
    if (Flow.busy() || s.target >= 1) return;
    const helper = this.helpers.find(h => h.seg === i && !h.helped && Math.abs(me.x - h.a.x) < 108);
    if (!this.bucket && helper && !this.filling) {
      Flow.prompt(helper.a, '帮忙倒');
      if (Keys.hit('act')) {
        helper.helped = true; this.solHelpCount++;
        me.face(1); me.act = 'draw'; me.drive = 0; this.pouring = 0.9; Flow.control = false;
        this.helperPour(helper, 1 / NIGHT.buckets + 0.001, 0.75);
      }
      return;
    }
    if (!this.bucket && Flow.near(stations[i], 72)) {
      Flow.prompt(me, '汲水');
      if (Keys.held('act')) {
        if (!this.filling) {
          this.filling = true; Flow.control = false; me.drive = 0; me.act = 'draw'; Sfx.play('draw');
        }
        this.fill += dt / NIGHT.fillSec;
        if (this.fill >= 1) {
          this.bucket = 1; this.tong.water = 1; this.fill = 0; this.filling = false;
          Flow.control = true; me.act = 'stand'; Sfx.stop('draw'); Sfx.play('bucket');
          Flow.hint('去这段城墙前沿泼水');
        }
      } else if (this.filling) {
        this.filling = false; this.fill = 0; Flow.control = true; me.act = 'stand'; Sfx.stop('draw');
      }
    } else if (this.bucket && Math.abs(me.x - aimAt(s)) < 90) {
      Flow.prompt(me, '泼水');
      if (Keys.hit('act')) { me.face(-1); me.drive = 0; this.pour(s); }
    }
  };

  scene.helpersStep = function(dt) {
    if (!this.playing) return;
    for (const h of this.helpers) {
      if (h.seg !== this.solSegment || h.a.act === 'pour' || this.segs[h.seg].target >= 1) continue;
      h.cool -= dt;
      if (h.cool > 0) continue;
      h.cool = 9;
      h.ownPours = (h.ownPours || 0) + 1;
      const available = Math.max(0, 2 / NIGHT.buckets - this.segs[h.seg].target);
      this.helperPour(h, Math.min(0.08, available), 0.48);
    }
  };
  scene.helperPour = function(helper, amount, volume) {
    if (helper.a.act === 'pour') helper.a.actT = 0;
    helper.a.face(-1);
    helper.a.act = 'pour';
    helper.tong.water = 1;
    const serial = helper.pourSerial = (helper.pourSerial || 0) + 1;
    this.later(0.36, () => {
      if (helper.pourSerial !== serial) return;
      helper.tong.water = 0;
      const s = this.segs[helper.seg];
      const mouth = Puppets.mouth(helper.tong);
      this.splash.push({x:U.clamp(mouth?.x ?? helper.a.x, s.x0+24,s.x1-24), t:0});
      s.target = Math.min(1, s.target + amount);
      Sfx.play('splash', volume);
    });
    this.later(1.5, () => {
      if (helper.pourSerial !== serial) return;
      helper.a.act = 'stand'; helper.tong.water = 1;
    });
  };

  const update = scene.update;
  scene.update = function(dt) {
    update.call(this, dt);
    if (!this.playing) return;
    if (!this.solLuoMoved) {
      this.solLuoMoved = true;
      this.luo.walkTo(856, 180);
    }
    const next = this.segs.findIndex(s => s.level < 0.999);
    if (next >= 0 && next !== this.solSegment) {
      this.solSegment = next;
      this.archers.forEach(({a}, i) => {
        if (!a.solDown) a.walkTo((next === 1 ? [1735, 2110] : [2035, 2520])[i], 170);
      });
      Flow.hint('向右去下一段城墙汲水');
    }
    Stage.cam.bias = U.lerp(Stage.cam.bias, this.solSegment ? -40 : 120, 0.045);
  };

  const autoplay = scene.autoplay;
  scene.autoplay = function() {
    if (!this.playing || Flow.busy()) {
      if (this.solBot) { for (const code of keys) Input.simulate(code, false); this.solBot = null; }
      return autoplay.call(this);
    }
    const i = this.solSegment, s = this.segs[i], me = Flow.player;
    const helper = this.helpers.find(h => h.seg === i && !h.helped);
    const x = this.bucket ? aimAt(s) : helper ? helper.a.x - 68 : stations[i];
    const active = this.pouring <= 0 && s.target < 1;
    const delta = x - me.x;
    const walk = active && Math.abs(delta) > 28 && !this.filling;
    let action = active && !walk;
    if (helper && !this.bucket && !helper.ownPours) action = false;
    const enemy = this.enemy;
    if (action && this.bucket && this.segs[i].target >= 2 / NIGHT.buckets
        && (!enemy || enemy.seg !== i || !(enemy.solLadder >= 1) || enemy.climb < 0.075)) action = false;
    if (action && (this.bucket || helper)) action = Input.tick % 18 < 3;
    const held = [walk && delta < 0, walk && delta > 0, action];
    keys.forEach((key, j) => { if (!this.solBot || held[j] !== this.solBot[j]) Input.simulate(key, held[j]); });
    this.solBot = held;
  };
  return {cue};
})();
