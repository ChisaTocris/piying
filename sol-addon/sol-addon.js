// 《居庸七日》6.2sol 增补。放在现有脚本之后、页面 load 之前。
(() => {
  'use strict';

  const startAutotest = Autotest.start;
  Autotest.start = function () {
    const musicVolume = Sfx.volume;
    const synthVolume = Sound.volume;
    startAutotest.call(this);
    if (Game.demo) {
      Sfx.volume = musicVolume;
      Sound.volume = synthVolume;
    }
  };

  const drawAutotest = Autotest.draw;
  Autotest.draw = function (ctx) {
    if (!Game.demo) drawAutotest.call(this, ctx);
  };

  // 演示以实际创建的音轨为准。同一段音乐跨场景继续时，不重复记起点。
  // 合成声没有文件，记录实际使用的总增益和演出强度供录像后期重放。
  const log = Sfx._log;
  Sfx._log = function (action, name, volume, loop) {
    if (Game.demo) {
      if (action === 'music' || action === 'amb' || action === 'musicStop') return;
      if (action === 'play' && name === 'gun') volume = Sound.out?.gain.value ?? Sound.volume;
    }
    log.call(this, action, name, volume, loop);
  };

  const startLoop = Sfx.startLoop;
  Sfx.startLoop = function (name, loop) {
    startLoop.call(this, name, loop);
    if (Game.demo && this.loops[name].el) {
      const action = name === this.cur ? 'music' : 'amb';
      log.call(this, action, name, Math.min(1, (this.LEVEL[name] || 1) * this.volume), loop);
    }
  };

  for (const name of ['drum', 'warDrum']) {
    const play = Sound[name];
    Sound[name] = function (strength) {
      if (Game.demo) {
        Sfx._log('play', name, this.out?.gain.value ?? this.volume, false);
        const entry = window.__soundLog.at(-1);
        entry.file = '(synth) ' + name;
        entry.strength = strength ?? 1;
      }
      return play.call(this, strength);
    };
  }

  const render = Game.render;
  Game.render = function () {
    render.call(this);
    if (Flow.mode === 'play') this.canvas.style.cursor = 'none';
  };

  function fallingInk(ctx, text, x, y, size, color, clock, align) {
    const progress = U.ease(U.clamp(clock, 0, 1));
    if (!progress) return;
    ctx.save();
    ctx.globalAlpha *= progress;
    if (progress < 1) {
      ctx.globalAlpha *= 0.9 + 0.1 * progress;
      U.text(ctx, text, x - 1.5 * (1 - progress), y - 11 * (1 - progress), size, color, { align, bold: align === 'center' });
    } else {
      U.text(ctx, text, x, y, size, color, { align, bold: align === 'center' });
    }
    ctx.restore();
  }

  Flow.drawUnrolled = function (ctx, slip, progress) {
    const k = U.clamp(progress, 0, 1);
    const width = U.lerp(210, 1240, U.easeOut(k / 0.3));
    const x = 960 - width / 2, y = 180, height = 720;
    const right = x + width;
    const passage = TEXT.passages[slip.pass];

    ctx.save();
    const paper = ctx.createLinearGradient(x, 0, right, 0);
    paper.addColorStop(0, '#ac8048');
    paper.addColorStop(0.16, '#d3af72');
    paper.addColorStop(0.83, '#d8b881');
    paper.addColorStop(1, '#a67943');
    ctx.fillStyle = paper;
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = '#65411e';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, width, height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 12, y + 4, width - 24, height - 8);
    ctx.clip();
    ctx.strokeStyle = 'rgba(75,48,25,0.16)';
    ctx.lineWidth = 1.5;
    for (let xx = right - 48; xx > x; xx -= 48) {
      ctx.beginPath();
      ctx.moveTo(xx, y + 5);
      ctx.lineTo(xx, y + height - 5);
      ctx.stroke();
    }

    const textClock = U.clamp((k - 0.26) / 0.66, 0, 1);
    const columns = this.columnsOfText(passage.text, 12);
    const title = Array.from(passage.book.replace(/[《》 ·]/g, ''));
    const titleX = right - 61;
    title.forEach((ch, i) => fallingInk(ctx, ch, titleX, y + 68 + i * 32, 26, '#9e2e22', textClock * 7 - i * 0.3, 'center'));
    columns.forEach((column, c) => {
      const columnX = titleX - 77 - c * 77;
      column.forEach((ch, i) => {
        const clock = (textClock - c * 0.38 / Math.max(1, columns.length - 1) - i * 0.022) / 0.28;
        fallingInk(ctx, ch, columnX, y + 66 + i * 36, 34, '#3f2614', clock, 'center');
      });
    });
    ctx.restore();

    const translationClock = U.clamp((k - 0.34) / 0.6, 0, 1);
    if (translationClock > 0) {
      ctx.save();
      ctx.globalAlpha = 0.9 * U.ease(translationClock / 0.23);
      ctx.fillStyle = '#f1e2c0';
      ctx.fillRect(x + 24, y + 586, width - 48, 100);
      ctx.restore();
      ctx.font = U.font(26);
      const lines = U.wrap(ctx, passage.plain, width - 96);
      lines.forEach((line, i) => {
        let left = x + 48;
        ctx.font = U.font(26);
        const widths = Array.from(line, ch => ctx.measureText(ch).width);
        const chars = Array.from(line);
        chars.forEach((ch, j) => {
          const clock = (translationClock - i * 0.13 - 0.54 * j / chars.length) / 0.3;
          fallingInk(ctx, ch, left, y + 621 + i * 34, 26, '#402a17', clock, 'left');
          left += widths[j];
        });
      });
    }
    ctx.restore();
  };

  const scenicObstacles = Flow.avoidRects;
  Flow.avoidRects = function () {
    const obstacles = scenicObstacles.call(this).slice();
    for (const actor of Stage.actors) {
      if (actor.visible === false || actor.alpha <= 0.01 || !actor.inst?.M?.head) continue;
      const motionOffset = (1 - U.easeOut(Stage.rise[actor.layer])) * 160;
      const corners = [[-76, -212], [76, -212], [-76, 30], [76, 30]]
        .map(([x, y]) => Puppets.pointOf(actor, 'head', x, y));
      const x = corners.map(pt => Stage.screenX(actor.layer, pt.x));
      const y = corners.map(pt => pt.y + motionOffset);
      obstacles.push({
        x: Math.min(...x) - 8, y: Math.min(...y) - 8,
        w: Math.max(...x) - Math.min(...x) + 16, h: Math.max(...y) - Math.min(...y) + 16,
      });
    }
    return obstacles;
  };

  const frame = { left: 42, right: 1878, top: 92, bottom: 1048 };

  function paddedBox(box, w, h) {
    const left = box.side === 'left' ? 27 : 3;
    const top = box.side === 'top' ? 27 : 3;
    return {
      x: box.x - left, y: box.y - top,
      w: w + left + (box.side === 'right' ? 27 : 3),
      h: h + top + (box.side === 'bottom' ? 27 : 11),
    };
  }

  function isClear(box, w, h, obstacles) {
    const area = paddedBox(box, w, h);
    return area.x >= frame.left && area.x + area.w <= frame.right &&
      area.y >= frame.top && area.y + area.h <= frame.bottom &&
      !obstacles.some(rect => U.overlap(area, rect));
  }

  function findPlace(w, h, anchors, obstacles, allowScenicFallback = true) {
    for (const anchor of anchors) {
      const box = { ...anchor, x: U.clamp(anchor.x, frame.left + 30, frame.right - w - 30) };
      if (isClear(box, w, h, obstacles)) return box;
    }

    const first = anchors[0];
    const xs = [frame.left + 4, frame.right - w - 4, U.clamp(first.x, frame.left + 4, frame.right - w - 4)];
    const ys = [frame.top + 4, frame.bottom - h - 12, U.clamp(first.y, frame.top + 4, frame.bottom - h - 12)];
    for (const rect of obstacles) {
      xs.push(rect.x - w - 4, rect.x + rect.w + 4);
      ys.push(rect.y - h - 12, rect.y + rect.h + 4);
    }
    let closest = null;
    let distance = Infinity;
    for (const x of xs) {
      for (const y of ys) {
        const score = (x - first.x) ** 2 + (y - first.y) ** 2;
        const box = { x, y, side: null };
        if (score < distance && isClear(box, w, h, obstacles)) {
          closest = box;
          distance = score;
        }
      }
    }
    if (closest) return closest;

    // 场景预留矩形比头部宽。空间不足时优先保住头脸，同时保留可操作的选项。
    if (allowScenicFallback) {
      const sceneCount = scenicObstacles.call(Flow).length;
      if (sceneCount) return findPlace(w, h, anchors, obstacles.slice(sceneCount), false);
    }
    return null;
  }

  Flow.place = function (w, h, actor) {
    const center = { x: 960 - w / 2, y: 390, side: null };
    if (!actor || actor.visible === false) return findPlace(w, h, [center], this.avoidRects());
    const head = this.headOf(actor);
    const k = actor.scale || 1;
    const y = U.clamp(head.cy - h / 2, frame.top + 30, frame.bottom - h - 30);
    const atWall = { x: head.x - w / 2, y: Stage.TOP + 40, side: 'top', at: head.x };
    const above = { x: head.x - w / 2, y: head.top - h - 105 * k - 36, side: 'bottom', at: head.x };
    const beside = [
      { x: head.x + 110 * k + 36, y, side: 'left', at: head.cy },
      { x: head.x - 110 * k - 36 - w, y, side: 'right', at: head.cy },
    ];
    return findPlace(w, h, actor.y < Stage.GROUND - 100 ?
      [atWall, above, ...beside, center] : [above, ...beside, center], this.avoidRects());
  };

  Flow.drawPrompt = function (ctx, prompt) {
    const point = this.screenOf(prompt.target);
    const label = prompt.label || '';
    ctx.save();
    ctx.font = U.font(30, true);
    const w = 92 + ctx.measureText(label).width;
    const box = findPlace(w, 64, [{ x: point.x - w / 2, y: point.y - 32 }], this.avoidRects());
    if (box) {
      paperPanel(ctx, box.x, box.y, w, 64, 0.88);
      UI.keycap(ctx, 'F', box.x + 12, box.y + 32, 26);
      U.text(ctx, label, box.x + 70, box.y + 33, 30, '#3a2010', { align: 'left', bold: true });
    }
    ctx.restore();
  };

  const sayBox = Flow.sayBox;
  Flow.sayBox = function (message) {
    // 原函数负责量字；定位使用当前帧的影人位置。
    if (!message.box) {
      const place = this.place;
      try {
        this.place = () => ({});
        sayBox.call(this, message);
      } finally {
        this.place = place;
      }
    }
    const { w, h, lines } = message.box;
    const box = this.place(w, h, this.speakerOf(message));
    return box ? { ...box, w, h, lines } : null;
  };

  const drawSay = Flow.drawSay;
  Flow.drawSay = function (ctx) {
    if (this.sayBox(this._say)) drawSay.call(this, ctx);
  };

  const choiceBox = Flow.choiceBox;
  Flow.choiceBox = function (choice) {
    if (!choice.box) {
      const place = this.place;
      try {
        this.place = () => ({ x: 0, y: 0 });
        choiceBox.call(this, choice);
      } finally {
        this.place = place;
      }
    }
    const { w, h, bw, bh, zones } = choice.box;
    const box = this.place(w, h, this.player);
    if (!box) return { zones: [] };
    return { ...box, w, h, bw, bh, zones: zones.map(zone => ({ ...zone, x: box.x, y: zone.y + box.y })) };
  };

  const drawChoice = Flow.drawChoice;
  Flow.drawChoice = function (ctx) {
    if (this.choiceBox(this._choice).zones.length) drawChoice.call(this, ctx);
  };

  const ending = Scenes.get('ending');
  const endingStart = ending.start;
  ending.start = function () {
    endingStart.call(this);
    this.selected = 0;
  };

  ending.update = function (dt) {
    this.pt += dt;
    Stage.torches = U.clamp((this.pt - 1.2) / 1.1, 0, 8);
    if (!this.page && this.pt > 11) {
      this.page = true;
      this.pageT = 0;
    }
    if (this.page) this.pageT += dt;
    if (!this.ready()) return;
    if (Keys.hit('up')) this.selected = 0;
    if (Keys.hit('down')) this.selected = 1;
    if (Keys.hit('act') || Keys.hit('ok')) {
      if (this.selected === 0) this.again();
      else Flow.toTitle();
    }
  };

  ending.zones = function () {
    if (!this.ready()) return [];
    return [
      { id: 'again', x: 624, y: 900, w: 300, h: 92 },
      { id: 'home', x: 996, y: 900, w: 300, h: 92 },
    ];
  };

  // 仅按句号等句末标点划分，逐字保留原文、译文和省略号。
  function sentences(text) {
    return text.match(/[^。！？]+[。！？]*|[。！？]+/gu) || [];
  }

  const passages = TEXT.passages.map(passage => {
    const original = sentences(passage.text);
    const translation = sentences(passage.plain);
    return { book: passage.book, pairs: original.map((text, i) => ({ text, plain: translation[i] || '' })) };
  });

  const verticalMarks = { '，': '︐', '。': '︒', '、': '︑', '…': '︙', '：': '︓', '；': '︔' };
  const endingTop = 153, endingLeading = 40, endingRows = 18;
  const columns = [];
  let columnX = 0;
  for (const [passageIndex, passage] of passages.entries()) {
    if (passageIndex) columnX += 35;
    for (const [pairIndex, pair] of passage.pairs.entries()) {
      if (pairIndex) columnX += 15;
      for (const [source, text] of [[true, pair.text], [false, pair.plain]]) {
        const chars = Array.from(text);
        let first = true;
        while (chars.length) {
          let count = Math.min(chars.length, endingRows);
          while (count > 1 && verticalMarks[chars[count]]) count--;
          columns.push({
            x: columnX, text: chars.splice(0, count), source, passageIndex,
            title: source && first && pairIndex === 0 ? passage.book : null,
          });
          columnX += 50;
          first = false;
        }
        if (source) columnX += 7;
      }
    }
  }

  function endingColumn(ctx, text, x, top, size, color, leading) {
    Array.from(text).forEach((ch, i) => {
      const mark = verticalMarks[ch];
      U.text(ctx, mark || ch, x + (mark ? 6 : 0), top + i * leading, size, color, { bold: !mark });
    });
  }

  ending.draw = function (ctx) {
    if (!this.page) return;
    const t = this.pageT, opacity = U.clamp(t / 1.2, 0, 1);
    ctx.fillStyle = 'rgba(22,26,42,' + (0.9 * opacity) + ')';
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

    const f = (t % 4) / 4;
    ctx.save();
    ctx.globalAlpha = 0.1 * Math.min(1, f / 0.2, (1 - f) / 0.2) * opacity;
    U.text(ctx, TEXT.moments[Math.floor(t / 4) % TEXT.moments.length], 960, 540, 120, '#e8d3a0', { bold: true });
    ctx.restore();

    const firstCenter = frame.right - 22, lastCenter = frame.left + 22;
    const scaleX = (firstCenter - lastCenter) / columns.at(-1).x;
    columns.forEach((column, i) => {
      const alpha = U.ease((t - 1 - column.passageIndex * 2.4) / 1.2);
      const x = firstCenter - column.x * scaleX;
      ctx.save();
      ctx.globalAlpha = alpha;
      if (column.title) {
        const titleEnd = column.title.indexOf('》') + 1;
        const align = i === 0 ? 'right' : 'center';
        const titleX = i === 0 ? frame.right - 2 : x;
        U.text(ctx, column.title.slice(0, titleEnd), titleX, 83, 23, '#e6755b', { bold:true, align });
        const date = column.title.slice(titleEnd);
        if (date) U.text(ctx, date, titleX, 112, 20, '#e6755b', { align });
      }
      endingColumn(ctx, column.text, x, endingTop, column.source ? 38 : 36,
        column.source ? '#e8c98a' : '#f1ebe0', endingLeading);
      ctx.restore();
    });

    if (this.ready()) {
      this.zones().forEach((zone, i) => {
        UI.button(ctx, zone, TEXT.endButtons[zone.id], this.selected === i, { size: 40 });
      });
      if (TEXT.credits) U.text(ctx, TEXT.credits, 1860, 1050, 20, '#8f96a8', { align: 'right' });
    }
  };
})();

