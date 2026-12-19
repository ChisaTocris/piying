// =============================================================
// 声音合成（从《皮影格斗》engine/sound.js 原样复制，2026-12-19 只加了火器 gun()）。
// 这个项目里，音乐、环境声、汲水泼水结冰这些用甲的音乐包（assets/sound/，由 engine/sfx.js 放）；
// 这里只用：鼓 drum（点菜单）、火器 gun（当夜最后火器响）、战鼓 warDrum。
// 总音量 Sound.volume；自测和 ?mute=1 时是 0。下面是《皮影格斗》原来的说明。
// -------------------------------------------------------------
// 声音：全用浏览器自带的声音合成做，不用任何音频文件。
// -------------------------------------------------------------
// 兵器的声音（2026-12-04 重做了两回）：
//   挥 swing ：一道“风声”。做法是一股噪声过一个很窄的滤波器（窄了才有“咻”的音高），滤波器的位置和音量都跟着“挥得多快”走，
//             所以音高先升后降、音量先大后小。剑细、挥得快：高而短的一声“咻”；长柄大刀粗、沉：低而长的一声“呼”，
//             底下再垫一层很低的“嗡”（hum）——八十二斤的刀，抡起来要有分量。用户说过第二回的大刀“非常轻，跟玩具一样”，别再做轻了。
//             （第一回是“一团噪声 + 音量快速抖动”，用户说大刀像塑料袋、剑没有破空感，所以改成这样。别再加“抖动”。）
//   打中 hit ：剑是“嚓”的一下；大刀是重的一下加“嚓”。都很短，不拖成鼓声。
//   被挡住 clang：铁器磕铁器，“锵”的一声（见 fm）。
//   哪个人物用哪种兵器的声音，写在人物文件的 sound.weapon 里（'sword' 剑 / 'glaive' 长柄大刀）。
// 戏台上的家伙：只剩鼓 drum，用在菜单、开场动画、合幕。
// 大招和“斩”里的声音：破甲 cleave、斟酒 pour、战鼓 warDrum、踏地 stomp。什么时候响由画面那边定（人物文件 ult.cues、engine/ultimate.js），这样声音才和画面对得上。
// 不要的（用户 2026-12-04 说的，别再加回来）：锣和梆子（他说的“当”的那一声：开局的是梆子，“斩”那里的是锣）；放技能、放大招时喊的戏腔（“听着很诡异”）。
// 浏览器规定要先按过键才能出声，所以第一次按键时才打开声音。
// =============================================================
const Sound = {
  ctx: null,
  out: null,
  volume: 0.7,

  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.setup(new AC());
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) { this.ctx = null; }
  },

  // 接线：所有声音 → 总音量 → 压一压（几个声音叠在一起时别炸）→ 喇叭
  setup(c) {
    this.ctx = c;
    const comp = c.createDynamicsCompressor();
    this.out = c.createGain();
    this.out.gain.value = this.volume;
    this.out.connect(comp); comp.connect(c.destination);
    // 一段白噪声：风声、鼓皮、砍中的“嚓”都用它
    const len = c.sampleRate;
    this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  },

  ready() { return this.ctx && this.ctx.state === 'running'; },

  // ---------------- 三样零件 ----------------
  // 让一个数随时间走：pts = [[多少秒后, 数值], …]。exp = true 按“指数”走（频率、衰减用它更自然），否则按直线走
  ride(param, t, pts, exp) {
    const v = x => (exp ? Math.max(0.0001, x) : x);
    param.setValueAtTime(v(pts[0][1]), t + pts[0][0]);
    for (let i = 1; i < pts.length; i++) {
      if (exp) param.exponentialRampToValueAtTime(v(pts[i][1]), t + pts[i][0]);
      else param.linearRampToValueAtTime(pts[i][1], t + pts[i][0]);
    }
  },

  // 一个音。wave 波形；f = [[秒, 频率]…]；g = [[秒, 音量]…]；ring = true 音量按指数衰减（金属的余音）；at 晚几秒开始
  note({ wave, f, g, ring, to, at }) {
    const c = this.ctx, t = c.currentTime + (at || 0);
    const o = c.createOscillator(), a = c.createGain();
    o.type = wave || 'sine';
    this.ride(o.frequency, t, f, true);
    this.ride(a.gain, t, g, !!ring);
    o.connect(a); a.connect(to || this.out);
    const end = g[g.length - 1][0];
    o.start(t + g[0][0]); o.stop(t + end + 0.05);
  },

  // 一股噪声过滤波器。type 滤波器（bandpass 只留中间一段 / lowpass 只留低的 / highpass 只留高的）；q 多尖；
  // f = [[秒, 频率]…]；g = [[秒, 音量]…]；am = [每秒抖几下, 抖多深]：音量快速抖动，听起来有“撕开”的毛边
  rush({ type, q, f, g, am, to, at }) {
    const c = this.ctx, t = c.currentTime + (at || 0);
    const s = c.createBufferSource(), flt = c.createBiquadFilter(), a = c.createGain();
    s.buffer = this.noise; s.loop = true;
    flt.type = type || 'bandpass'; flt.Q.value = q || 1;
    this.ride(flt.frequency, t, f, true);
    this.ride(a.gain, t, g, false);
    s.connect(flt);
    const end = g[g.length - 1][0];
    if (am) {
      const shake = c.createGain(), lfo = c.createOscillator(), depth = c.createGain();
      shake.gain.value = 1 - am[1] / 2;
      lfo.type = 'sawtooth'; lfo.frequency.value = am[0];
      depth.gain.value = am[1] / 2;
      lfo.connect(depth); depth.connect(shake.gain);
      flt.connect(shake); shake.connect(a);
      lfo.start(t + g[0][0]); lfo.stop(t + end + 0.05);
    } else flt.connect(a);
    a.connect(to || this.out);
    s.start(t + g[0][0], Math.random() * 0.5); s.stop(t + end + 0.05);
  },

  // 让一个数顺着一条曲线走：从 t0 开始走 dur 秒，fn(0~1) 给出每一刻的值（比一段一段的直线顺）
  shape(param, t0, dur, fn) {
    const n = 48, a = new Float32Array(n);
    for (let i = 0; i < n; i++) a[i] = fn(i / (n - 1));
    param.value = a[0];
    param.setValueCurveAtTime(a, t0, dur);
  },

  // 一道风声。f0 起头和收尾的频率，f1 挥得最快那一刻的频率；q 滤波器多窄（越大越有音高）；g 最响多响；
  // dur 多长；peak 最快的那一刻在整段的哪里（0~1）；sharp 越大，响的那一下越集中；wide = true 只过一道滤波器（宽的气声），
  // 不写就过两道（窄，听得出音高在滑）；at 晚几秒开始
  whoosh({ f0, f1, q, g, dur, peak, sharp, wide, at }) {
    const c = this.ctx, t = c.currentTime + (at || 0);
    const s = c.createBufferSource(), a = c.createGain();
    s.buffer = this.noise; s.loop = true;
    const pk = peak || 0.45, sh = sharp || 2;
    const speed = x => Math.sin((x < pk ? x / pk : (1 - x) / (1 - pk)) * Math.PI / 2);     // 挥得多快：0 → 1 → 0
    let last = s;
    for (let i = 0; i < (wide ? 1 : 2); i++) {
      const flt = c.createBiquadFilter();
      flt.type = 'bandpass'; flt.Q.value = q;
      this.shape(flt.frequency, t, dur, x => f0 + (f1 - f0) * speed(x));
      last.connect(flt); last = flt;
    }
    this.shape(a.gain, t, dur, x => g * Math.pow(speed(x), sh));
    last.connect(a); a.connect(this.out);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
  },

  // 很低的一声“嗡”：重东西抡起来带的那股沉劲。两个差一点点的低音叠在一起（发厚），削掉高处，音高和音量跟着“抡得多快”走。
  // f0 起头和收尾的音高，f1 最快时的音高；g 多响；dur 多长；peak 最快的那一刻在整段的哪里；at 晚几秒开始
  hum({ f0, f1, g, dur, peak, at }) {
    const c = this.ctx, t = c.currentTime + (at || 0), pk = peak || 0.5;
    const speed = x => Math.sin((x < pk ? x / pk : (1 - x) / (1 - pk)) * Math.PI / 2);
    const dull = c.createBiquadFilter(), a = c.createGain();
    dull.type = 'lowpass'; dull.Q.value = 0.7;
    this.shape(dull.frequency, t, dur, x => 180 + 520 * speed(x));
    this.shape(a.gain, t, dur, x => g * Math.pow(speed(x), 1.5));
    [1, 1.013].forEach(k => {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      this.shape(o.frequency, t, dur, x => (f0 + (f1 - f0) * speed(x)) * k);
      o.connect(dull); o.start(t); o.stop(t + dur + 0.03);
    });
    dull.connect(a); a.connect(this.out);
  },

  // 一下金属的余音：一组不成倍数的音叠在一起（成倍数的是乐器，不成倍数的才像铁）。每个音再配一个只差一点点的“双胞胎”，
  // 两个音互相打架，余音就会微微发颤。list = [[频率, 音量, 多长]…]；at 晚几秒开始
  ring(list, at) {
    list.forEach(([f, v, len]) => {
      this.note({ wave: 'sine', f: [[0, f], [len, f * 0.992]], g: [[0, v], [len, 0]], ring: true, at });
      this.note({ wave: 'sine', f: [[0, f * 1.007], [len, f * 1.001]], g: [[0, v * 0.7], [len * 0.8, 0]], ring: true, at });
    });
  },

  // ---------------- 兵器 ----------------
  // 挥兵器。kind：'glaive' 长柄大刀，别的都按单手剑；heavy = 重的一下（第三下、技能），响一点、长一点
  swing(kind, heavy) {
    if (!this.ready()) return;
    const k = heavy ? 1.25 : 1, r = 0.94 + Math.random() * 0.12;      // 每次略有不同，不死板
    if (kind === 'glaive') {
      const d = heavy ? 0.56 : 0.5;                                    // 又沉又长的一声“呼”，底下垫着“嗡”
      this.whoosh({ f0: 330 * r, f1: 1150 * r, q: 3.2, g: 1 * k, dur: d, peak: 0.55, sharp: 2 });               // 刀头破开空气
      this.whoosh({ f0: 170 * r, f1: 520 * r, q: 3, g: 2 * k, dur: d, peak: 0.56, sharp: 1.8 });                // 刀身：这一层最响，是“呼”的主体
      this.whoosh({ f0: 70 * r, f1: 170 * r, q: 2, g: 1.8 * k, dur: d, peak: 0.58, sharp: 1.5, wide: true });     // 长杆：很低的一股风
      this.whoosh({ f0: 700, f1: 2400, q: 1, g: 0.08 * k, dur: d, peak: 0.55, sharp: 3, wide: true });             // 一点顺的气声
      this.hum({ f0: 52 * r, f1: 104 * r, g: 0.32 * k, dur: d, peak: 0.56 });                                      // 分量：很低的“嗡”
    } else {
      const d = heavy ? 0.24 : 0.2;                                    // 又快又尖的一声“咻”
      this.whoosh({ f0: 900 * r, f1: 3200 * r, q: 6, g: 1.15 * k, dur: d, peak: 0.5, sharp: 2.5 });           // 剑尖：最高、最响的一道
      this.whoosh({ f0: 500 * r, f1: 1700 * r, q: 5, g: 0.7 * k, dur: d, peak: 0.52, sharp: 2.2 });          // 剑身
      this.whoosh({ f0: 2000, f1: 6000, q: 1, g: 0.1 * k, dur: d, peak: 0.5, sharp: 3, wide: true });         // 一点气声
    }
  },

  // 打中了。strength：轻的 0.9 左右，重的 1.2 以上
  hit(kind, strength) {
    if (!this.ready()) return;
    const s = strength || 1, r = 0.93 + Math.random() * 0.14;
    if (kind === 'glaive') {
      this.rush({ type: 'bandpass', q: 1, f: [[0, 2600 * r], [0.12, 700]], g: [[0, 0.9 * s], [0.02, 0.9 * 0.7 * s], [0.14, 0]] });                  // “嚓”：砍进去
      this.rush({ type: 'lowpass', q: 0.8, f: [[0, 1100], [0.2, 260]], g: [[0, 0.9 * s], [0.04, 0.9 * 0.8 * s], [0.24, 0]] });                    // 砍实了：一大团闷响
      this.note({ wave: 'sine', f: [[0, 128 * r], [0.2, 40]], g: [[0, 0], [0.008, 0.9 * s], [0.07, 0.9 * 0.6 * s], [0.26, 0]], at: 0.012 });      // 八十二斤落下来的那一下
      this.note({ wave: 'triangle', f: [[0, 236 * r], [0.12, 96]], g: [[0, 0], [0.006, 0.9 * 0.5 * s], [0.15, 0]], at: 0.012 });                 // 同一下，高一层：小喇叭也听得见
      this.ring([[640 * r, 0.09 * s, 0.3], [965 * r, 0.09 * 0.8 * s, 0.24], [1490 * r, 0.09 * 0.6 * s, 0.18], [2230 * r, 0.09 * 0.4 * s, 0.13]]);       // 大刀的铁声：低、厚
    } else {
      this.rush({ type: 'bandpass', q: 0.9, f: [[0, 3400 * r], [0.06, 2200 * r]], g: [[0, 0.92 * s], [0.012, 0.74 * s], [0.07, 0]] });           // “嚓”
      this.rush({ type: 'bandpass', q: 1.1, f: [[0, 1300 * r], [0.05, 800 * r]], g: [[0, 0.45 * s], [0.055, 0]] });                              // 砍实了：中间的一点分量
      this.note({ wave: 'sine', f: [[0, 190 * r], [0.06, 84]], g: [[0, 0], [0.005, 0.42 * s], [0.07, 0]] });                                     // 底下很短的一点闷响（短，才不像鼓）
      this.note({ wave: 'sine', f: [[0, 2640 * r], [0.12, 2600 * r]], g: [[0, 0.1 * s], [0.14, 0]], ring: true });                               // 刃口的一点金属声
      this.note({ wave: 'sine', f: [[0, 3960 * r], [0.1, 3900 * r]], g: [[0, 0.06 * s], [0.1, 0]], ring: true });
    }
  },

  // 被挡住：铁器磕在铁器上，“锵”的一声。磕上那一瞬间的脆响（很短的一股高处的噪声）+ 一组高处的金属余音。
  // 都在高处、都很短：低了、长了就成了锣声（“当”），用户不要那个
  clang(kind) {
    if (!this.ready()) return;
    const r = 0.96 + Math.random() * 0.08, m = (kind === 'glaive' ? 0.74 : 1) * r, L = kind === 'glaive' ? 1.25 : 1;
    this.rush({ type: 'bandpass', q: 0.8, f: [[0, 5200 * m], [0.03, 3600 * m]], g: [[0, 1], [0.008, 0.7], [0.035, 0]] });               // 磕上的那一下
    this.ring([[1850 * m, 0.19, 0.3 * L], [2480 * m, 0.22, 0.26 * L], [3310 * m, 0.19, 0.22 * L], [4170 * m, 0.14, 0.17 * L], [5230 * m, 0.1, 0.13 * L], [6620 * m, 0.07, 0.1 * L]]);
    this.note({ wave: 'sine', f: [[0, 330 * m], [0.04, 200 * m]], g: [[0, 0], [0.003, 0.12], [0.045, 0]] });                             // 一点分量：手上震了一下
  },

  // ---------------- 大招和“斩”里的声音（都要和画面对上，什么时候响由画面那边定） ----------------
  // 利刃破甲（“斩”的那一刀）：先是刀破空的一声“咻”，紧跟着“嚓——”地切开铁甲（一股往下滑的噪声 + 几个往下滑的金属音），
  // 底下一声很短的闷响是分量。没有长的余音：拖长了就成了锣
  cleave() {
    if (!this.ready()) return;
    this.whoosh({ f0: 1100, f1: 4200, q: 6, g: 0.7, dur: 0.13, peak: 0.6, sharp: 2.5 });                                             // 破空
    this.whoosh({ f0: 600, f1: 2000, q: 4, g: 0.5, dur: 0.13, peak: 0.6, sharp: 2.2 });
    const at = 0.1;                                                                                                                      // 切进去
    this.rush({ type: 'bandpass', q: 1.1, f: [[0, 5200], [0.22, 1300]], g: [[0, 0.46], [0.03, 0.35], [0.24, 0]], at });               // “嚓——”
    [[3900, 2500, 0.078, 0.26], [2950, 1850, 0.07, 0.3], [5300, 3600, 0.046, 0.2], [1900, 1250, 0.05, 0.32]].forEach(([f0, f1, v, len]) => {
      this.note({ wave: 'sawtooth', f: [[0, f0], [len, f1]], g: [[0, v * 0.5], [len, 0]], ring: true, at });                          // 铁被撕开：音高往下滑
      this.note({ wave: 'sine', f: [[0, f0 * 1.013], [len, f1 * 1.02]], g: [[0, v], [len, 0]], ring: true, at });
    });
    this.note({ wave: 'sine', f: [[0, 120], [0.14, 44]], g: [[0, 0], [0.006, 0.36], [0.17, 0]], at });                                // 分量
    this.rush({ type: 'lowpass', q: 0.7, f: [[0, 700], [0.12, 240]], g: [[0, 0.3], [0.14, 0]], at });
  },

  // 斟酒：热酒从壶嘴落进杯里。主要是一串很短的“咕嘟”小泡声（每一声音高都往上一挑），杯里越满音高越高；
  // 底下垫一点很轻的水流声（只是一层气，不抖动）。dur 斟多久
  pour(dur) {
    if (!this.ready()) return;
    dur = dur || 0.4;
    const n = Math.round(dur * 64);
    for (let i = 0; i < n; i++) {
      const u = i / n, at = dur * (i + Math.random()) / n, len = 0.03 + 0.035 * Math.random();
      const f = (480 + 950 * u) * (0.82 + 0.36 * Math.random()), v = (0.07 + 0.09 * Math.random()) * Math.min(1, 4 * u + 0.35) * Math.min(1, 6 * (1 - u) + 0.2);
      this.note({ wave: 'sine', f: [[0, f], [len, f * 1.5]], g: [[0, 0], [0.004, v], [len, 0]], at });
    }
    this.rush({ type: 'bandpass', q: 1.1, f: [[0, 800], [dur, 1700]], g: [[0, 0], [0.05, 0.045], [dur - 0.06, 0.045], [dur, 0]] });
  },

  // 帐外的战鼓（“关外鼓声大振”）：比戏台上的鼓大、沉、远。一声“咚”，后面跟一声更轻更闷的回响，像隔着营帐传进来。k 多响
  warDrum(k) {
    if (!this.ready()) return;
    k = k || 1;
    [[0, 1], [0.11, 0.3]].forEach(([at, e]) => {
      this.note({ wave: 'sine', f: [[0, 176], [0.07, 84], [0.5, 50]], g: [[0, 0.0001], [0.008, 0.85 * k * e], [0.5, 0.0001]], ring: true, at });
      this.note({ wave: 'triangle', f: [[0, 108], [0.35, 46]], g: [[0, 0.0001], [0.008, 0.4 * k * e], [0.36, 0.0001]], ring: true, at });
      this.rush({ type: 'lowpass', q: 0.7, f: [[0, 520], [0.1, 190]], g: [[0, 0.4 * k * e], [0.12, 0]], at });
    });
  },

  // 一大队人齐步踩下去的一脚。十来只脚先后差一点点落地（全同时就成了敲鼓；差一点点才像一队人）。
  // 每只脚 = 脚跟砸在土上的一声闷响 + 一股沙土声 + 一点碎石声。最后是身上铁甲跟着一震。k 多响
  stomp(k) {
    if (!this.ready()) return;
    k = k || 1;
    for (let i = 0; i < 10; i++) {
      const at = Math.random() * 0.07, r = 0.8 + Math.random() * 0.4;
      this.note({ wave: 'sine', f: [[0, 105 * r], [0.09, 44 * r]], g: [[0, 0], [0.005, 0.2 * k], [0.12, 0]], at });
      this.rush({ type: 'lowpass', q: 0.7, f: [[0, 1100 * r], [0.1, 300]], g: [[0, 0.24 * k], [0.02, 0.16 * k], [0.12, 0]], at });
      this.rush({ type: 'bandpass', q: 1, f: [[0, 2600 * r], [0.04, 1700]], g: [[0, 0.07 * k], [0.045, 0]], at: at + 0.005 });
    }
    this.rush({ type: 'bandpass', q: 2.5, f: [[0, 4600], [0.07, 3400]], g: [[0, 0], [0.01, 0.07 * k], [0.08, 0]], at: 0.03 });
  },

  // ---------------- 戏台上的家伙 ----------------
  // 一个音：频率从 f0 滑到 f1，音量 peak，长 len 秒（鼓用）
  tone(type, f0, f1, peak, len) {
    this.note({ wave: type, f: [[0, f0], [len, Math.max(1, f1)]], g: [[0, 0.0001], [0.006, peak], [len, 0.0001]], ring: true });
  },

  // 鼓：菜单、开场亮相、大幕合上
  drum(strength) {
    if (!this.ready()) return;
    const k = strength || 1, p = 0.92 + Math.random() * 0.16;
    this.tone('sine', 150 * p, 52, 0.9 * k, 0.34);
    this.tone('triangle', 90 * p, 45, 0.35 * k, 0.22);
    this.rush({ type: 'bandpass', q: 0.9, f: [[0, 900], [0.07, 900]], g: [[0, 0.35 * k], [0.07, 0]] });
  },

  // 火器（铜手铳）一响：一下很短的爆开（噪声过低通，0.35 秒按指数收掉，不抖）+ 底下一声闷的“嗵”。k 多响。
  // 一排人齐放就隔几十毫秒连着叫几次
  gun(k) {
    if (!this.ready()) return;
    k = k || 1;
    this.rush({ type: 'lowpass', q: 0.8, f: [[0, 2600], [0.06, 900], [0.35, 160]], g: [[0, 0.75 * k], [0.03, 0.42 * k], [0.35, 0]] });
    this.note({ wave: 'sine', f: [[0, 120], [0.25, 42]], g: [[0, 0.0001], [0.006, 0.9 * k], [0.45, 0.0001]], ring: true });
    this.rush({ type: 'bandpass', q: 1.2, f: [[0, 600], [0.9, 300]], g: [[0, 0], [0.08, 0.06 * k], [0.9, 0]], at: 0.05 });   // 远处的回响
  },

  // 自测用：不出声，把每一种声音都“造”一遍，看有没有哪一种会出错。返回出错的名字（空的 = 都没问题）
  dryRun() {
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OC) return [];
    const keep = [this.ctx, this.out, this.noise, this.ready], bad = [];
    try {
      this.setup(new OC(1, 4410, 44100));
      this.ready = () => true;
      const list = [['挥剑', () => this.swing('sword')], ['挥剑（重）', () => this.swing('sword', true)], ['挥大刀', () => this.swing('glaive')], ['挥大刀（重）', () => this.swing('glaive', true)],
        ['剑打中', () => this.hit('sword', 1)], ['大刀打中', () => this.hit('glaive', 1.3)], ['剑被挡', () => this.clang('sword')], ['大刀被挡', () => this.clang('glaive')],
        ['鼓', () => this.drum(1)], ['斩（破甲）', () => this.cleave()], ['斟酒', () => this.pour(0.4)], ['战鼓', () => this.warDrum(1)], ['踏地', () => this.stomp(1)],
        ['火器', () => this.gun(1)]];
      for (const [name, fn] of list) { try { fn(); } catch (e) { bad.push(name + '：' + e.message); } }
    } catch (e) { bad.push('接线：' + e.message); }
    [this.ctx, this.out, this.noise, this.ready] = keep;
    return bad;
  },
};
