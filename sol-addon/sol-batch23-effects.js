(() => {
  const night = Scenes.get('night');
  const day7 = Scenes.get('day7');
  const { cue } = SolNight;

  const mountains = SET.clampMountains;
  SET.clampMountains = function(ctx, light) {
    mountains.call(this, ctx, light);
    if (Flow.name !== 'day1' && Flow.name !== 'day7') return;
    ctx.save();
    if (Flow.name === 'day1') ctx.translate(-230, 0);
    const ridge = [[1600,540],[1780,334],[1844,346],[1968,202],[2041,222],[2182,118],[2254,176],[2450,164],[2820,334],[2820,940],[1600,940]];
    const face = [[1780,540],[1968,202],[1995,304],[2082,376],[2182,118],[2254,176],[2342,253],[2480,319],[2560,536]];
    function polygon(points, color) {
      ctx.fillStyle = color; ctx.beginPath();
      points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
      ctx.closePath(); ctx.fill();
    }
    polygon(ridge,Stage.mix('near','wallDark',0.38,0.98));
    polygon(face,Stage.mix('near','ink',0.32,0.52));
    ctx.strokeStyle=Stage.rgba('glow',0.38); ctx.lineWidth=2; ctx.beginPath();
    ctx.moveTo(1781,336);ctx.lineTo(1847,367);ctx.lineTo(1964,215);
    ctx.moveTo(2113,246);ctx.lineTo(2182,132);ctx.lineTo(2255,191);ctx.lineTo(2332,213);ctx.stroke();
    ctx.restore();
  };

  // 射一箭。side 0 = 城头往关下射（箭从弓上顺着拉弓的角度斜着下去，几乎不往上拱）；1 = 关下往城头回射（往上抛）
  // 箭的弧度：arc 是飞到一半时比直线高出多少（像素）
  const ARC = [12, 40];
  function aimPoint(target) { return {x:target.x, y:target.y-(target.def.family==='rider'?233:122)*target.scale}; }
  function shoot(scene, source, target, ground, side, hit) {
    const hand=Puppets.hand(source,'F') || {x:source.x,y:source.y-160};
    const dur=side?0.89:0.62;
    const p=aimPoint(target);
    const targetX=p.x+(target.walk ? target.facing*target.walk.speed*dur : 0);
    const tx=hit ? targetX : ground.x;
    const ty=hit ? p.y : ground.y;
    scene.solShots.push({sx:hand.x,sy:hand.y,tx,ty,dur,side,arc:ARC[side],t:0,actor:hit?target:null});
    cue('bowstring',side?0.46:0.65);
  }
  // 城头上的弓手：先挑好射谁，转过去，0.8 秒里慢慢拉满（姿势、弦、搭着的箭见 sol-batch23-puppets.js 的 aimPose 和 puppets.js 的弓），拉满停一下再松手
  const AIM_T = 1.0;
  night.arrowsStep = function(dt) {
    if (this.playing) {
      const segment=this.segs[this.solSegment], center=(segment.x0+segment.x1)/2;
      for (const [i, ar] of this.archers.entries()) {
        const a=ar.a;
        ar.cool-=dt;
        if (a.solDown) { a.solAim=0; ar.aim=null; continue; }
        if (a.walk) { a.solAim=0; ar.aim=null; ar.cool=Math.max(ar.cool,AIM_T+0.2); continue; }   // 走着不拉弓
        if (!ar.aim && ar.cool<=AIM_T) {
          const n=this.solArrowIndex[0]++;
          // 挑离得远一点的（隔开 380 以上），箭斜着下去看得清；近处没有远的就照旧轮着挑
          const active=this.group.filter(g=>!g.solDown && !g.riderless);
          const far=active.filter(g=>Math.abs(g.x-a.x)>=380);
          const pool=far.length ? far : active;
          const target=pool[n%pool.length];
          if (!target) { ar.cool=AIM_T+0.5; continue; }
          a.face(target.x>=a.x?1:-1);
          ar.aim={target, hit:n%3!==0 && target!==this.group[5], ground:{x:center-115+i*190,y:Stage.GROUND+8}};
        }
        if (ar.aim) {
          const tg=ar.aim.hit ? aimPoint(ar.aim.target) : ar.aim.ground;
          const hd=Puppets.hand(a,'F') || {x:a.x,y:a.y-200};
          const dx=Math.abs(tg.x-hd.x), dy=tg.y-hd.y;
          a.solAimDeg=U.clamp(Math.atan2(dy,Math.max(1,dx))*180/Math.PI,12,50);     // 往关下压多少度
          a.solAim=U.clamp((AIM_T-ar.cool)/0.8,0,1);
          if (ar.cool<=0) {
            shoot(this,a,ar.aim.target,ar.aim.ground,0,ar.aim.hit && !ar.aim.target.solDown);
            a.solAim=0; a.solHold=0.3;                           // 松手：弦弹回去，姿势再停一下
            ar.aim=null; ar.cool=3.3+i*0.45;
          }
        }
      }
      this.arrowCool-=dt;
      const bowman=this.group[5];                                // 关下那个拿弓的敌兵：回射前也先拉开，往城头仰着射
      if (!bowman.solDown && this.arrowCool<=0.8) {
        const next=this.archers[this.solArrowIndex[1]%this.archers.length].a, hd=Puppets.hand(bowman,'F');
        if (hd) bowman.solAimDeg=-U.clamp(Math.atan2(hd.y-(next.y-122*next.scale),Math.max(1,Math.abs(next.x-hd.x)))*180/Math.PI+8,20,62);
        bowman.solAim=U.clamp((0.8-this.arrowCool)/0.6,0,1);
      }
      if (this.arrowCool<=0 && !bowman.solDown) {
        this.arrowCool=3.5; bowman.solAim=0; bowman.solHold=0.3;
        const n=this.solArrowIndex[1]++, target=this.archers[n%this.archers.length].a;
        // 没中的落点：扎在弓手身边那个垛口正面的上半截（垛口宽 56、间隔 30，从 836 起；高 0.42H，下半截有水桶挡着）
        const k=Math.round((target.x-28-836)/86)+(n%2?1:-1), mx=836+k*86+14+(n*17)%28;
        shoot(this,this.group[5],target,{x:mx,y:Stage.TOP-74-(n*23)%40},1,n%2===1 && !target.solDown);
      }
      this.solHoof-=dt;
      if (this.solHoof<=0) { this.solHoof=0.82; cue('hooves',0.39); }
    }
    for (const a of [...this.archers.map(ar=>ar.a),...this.group,...(this.solFallenRiders || [])]) {
      a.solDraw=Math.max(0,(a.solDraw||0)-dt);
      if (a.solDown) {
        a.solFall=Math.min(1,a.solFall+dt*2.6);                 // 中箭：往后一仰倒下（不闪白）
        a.solFlash=0;
        if (a.solFall===1) a.hold=true;
      } else if (this.playing && this.group.includes(a) && !a.walk) {
        const mounted=a.def.family==='rider';
        a.walkTo(a.x>a.solHome+15?a.solHome-108:a.solHome+122,mounted?112:43);
        a.act=mounted?'rideWalk':'spearWalk';
      }
    }
    for (const shot of this.solShots) {
      shot.t+=dt;
      if (shot.t<shot.dur) continue;
      const a=shot.actor;
      const hit=a && !a.solDown && !a.riderless && Math.abs(a.x-shot.tx)<80;
      if (hit) {
        let fallen = a;
        if (a.def.family === 'rider') {
          a.riderless = true;
          fallen = this.put(SolCast.enemy, {x:a.x-28*a.facing,y:a.y,scale:a.scale,facing:a.facing,z:a.z-0.1});
          (this.solFallenRiders ||= []).push(fallen);
        }
        fallen.walk=null; fallen.drive=0; fallen.act='slip'; fallen.solDown=true; fallen.solFall=0; fallen.solFlash=0; fallen.solAim=0;
        const bow=this.archers.find(ar=>ar.a===a);
        if (bow) {                                               // 弓脱手，掉在城头上斜躺着（照弓在手里时的位置和朝向起落）
          const hd=Puppets.hand(a,'F');
          bow.g.holder=null; bow.g.facing=a.facing;
          bow.g.solDrop={x0:hd?hd.x:a.x, y0:hd?hd.y+126*a.scale:a.y, x1:a.x+a.facing*30, y1:Stage.TOP, t:0};
          bow.g.x=bow.g.solDrop.x0; bow.g.y=bow.g.solDrop.y0; bow.g.angle=a._propAngle||0;
        }
        this.solHits.push({x:shot.tx,y:shot.ty,side:shot.side,age:0});
      } else {
        this.solMarks.push({...shot,age:0});                     // 没中：扎在地上或垛口上（落点就是射的时候定的）
      }
      cue(hit?'arrowHit':'arrowMiss',0.72);
    }
    this.solShots=this.solShots.filter(a=>a.t<a.dur);
    this.solMarks=this.solMarks.filter(a=>(a.age+=dt)<MARK_LIFE);
    for (const ar of this.archers) {                             // 掉下去的弓：0.35 秒落到城头，转成斜躺
      const d=ar.g.solDrop;
      if (!d || d.t>=1) continue;
      d.t=Math.min(1,d.t+dt/0.35);
      const e=d.t*d.t;
      ar.g.x=U.lerp(d.x0,d.x1,d.t); ar.g.y=U.lerp(d.y0,d.y1,e); ar.g.angle=U.lerp(d.a0??(d.a0=ar.g.angle||0),74,e);
    }
    this.solHits=this.solHits.filter(a=>(a.age+=dt)<0.32);
  };

  // 没中的箭扎住以后停多久（秒）：最后 0.6 秒淡掉
  const MARK_LIFE=1.8;
  // 一支箭：q = 飞到哪（0～1），stuck = 扎住了（箭头埋进去，只露箭杆和尾羽）
  function drawArrow(ctx,a,q,fade,stuck) {
    const arc=a.arc??(a.side?40:12);
    const dx=a.tx-a.sx,dy=a.ty-a.sy;
    const angle=Math.atan2(dy-arc*4*(1-2*q),dx);
    ctx.save();ctx.translate(a.sx+q*dx,a.sy+q*dy-arc*4*q*(1-q));ctx.rotate(angle);
    ctx.globalAlpha=fade;ctx.strokeStyle='#ecd6a2';ctx.lineWidth=2.6;ctx.beginPath();
    if (stuck) { ctx.moveTo(-51,0);ctx.lineTo(-9,0); }
    else ctx.moveTo(-51,0),ctx.lineTo(0,0);
    ctx.moveTo(-47,-4);ctx.lineTo(-39,0);ctx.lineTo(-47,4);ctx.stroke();
    if (!stuck) { ctx.fillStyle='#4b3a2c';ctx.beginPath();ctx.moveTo(4,0);ctx.lineTo(-8,-4);ctx.lineTo(-8,4);ctx.fill(); }
    ctx.restore();
  }
  const stepEnemy=night.enemyStep;
  night.enemyStep=function(dt) {
    const e=this.enemy;
    if (e && e.a && e.state==='wall' && (e.solLadder||0)<1) {
      e.solLadder=Math.min(1,(e.solLadder||0)+dt/1.15);
      e.a.act='stand';
      return;
    }
    stepEnemy.call(this,dt);
    const current=this.enemy;
    if (current && current.a && current.state==='wall') {
      const s=this.segs[current.seg], middle=(s.x0+s.x1)/2;
      current.a.x=middle-127+current.climb*139;
    }
  };
  function ladder(ctx,e,s) {
    const k=U.ease(e.solLadder), ground=Stage.GROUND-5, foot=(s.x0+s.x1)/2-130;
    const top=Stage.TOP-22, right=foot+145;
    ctx.save();
    ctx.translate(foot,ground);ctx.rotate(-1.30*(1-k));
    ctx.lineCap='round';ctx.globalCompositeOperation='multiply';
    ctx.strokeStyle='#8d6844';ctx.lineWidth=6;
    ctx.beginPath();
    for(let n=1;n<14;n++) {
      const t=n/14,x=(right-foot)*t,y=(top-ground)*t;
      ctx.moveTo(x,y);ctx.lineTo(x+42,y);
    }
    ctx.stroke();
    ctx.strokeStyle='#584334';ctx.lineWidth=9;ctx.beginPath();
    for(const offset of [0,42]) {
      ctx.moveTo(offset,0);ctx.lineTo(right-foot+offset,top-ground);
    }
    ctx.stroke();ctx.restore();
  }
  const startNight = night.start;
  night.start = function() {
    startNight.call(this);
    this.layers.push(Stage.add('mid', {z:9, draw:ctx=>{
      const e=this.enemy;
      if (e && e.a && e.solLadder && e.state!=='far') ladder(ctx,e,this.segs[e.seg]);
    }}));
  };
  const drawFx=night.drawFx;
  night.drawFx=function(ctx,now,light) {
    drawFx.call(this,ctx,now,light);
    for (const a of this.solShots) drawArrow(ctx,a,a.t/a.dur,0.98);
    for (const a of this.solMarks) drawArrow(ctx,a,1,U.clamp((MARK_LIFE-a.age)/0.6,0,0.91),true);
    for (const h of this.solHits) {
      ctx.save();ctx.globalAlpha=1-h.age/0.32;ctx.fillStyle='#ffd788';
      for(let i=0;i<6;i++) {
        const angle=i*Math.PI/3,r=11+h.age*90;
        ctx.fillRect(h.x+Math.cos(angle)*r,h.y+Math.sin(angle)*r,4,4);
      }
      ctx.restore();
    }
    const t=this.clock-this.solVolley;
    if (this.solVolley<0 || t>=5.7) return;
    ctx.save();
    for(let i=0;i<9;i++) {
      const r=52+t*31+(i%3)*12,x=1010+i*172-t*29,y=Stage.TOP-116-t*(13+i%4*4);
      ctx.globalAlpha=(0.78-i%3*0.08)*Math.min(1,5.7-t);
      ctx.drawImage(NightArt.smoke(),x-r,y-r,r*2,r*2);
    }
    ctx.restore();
  };

  night.volley=function*() {
    const occupied = [this.luo,this.laojun,Flow.player,...this.helpers.map(h=>h.a),...this.archers.map(ar=>ar.a)];
    const clear = x => occupied.every(a=>Math.abs(a.x-x)>59);
    const positions = [];
    for(let x=930;x<=2590 && positions.length<9;x+=46) {
      if (clear(x) && (!positions.length || x-positions.at(-1)>89)) positions.push(x);
    }
    const gunners = positions.map(x => {
      const a = this.put(SolCast.gunner, {x,y:Stage.TOP,facing:-1,z:21,scale:0.78});
      a.carry = 'gong';
      attachSilhouette(a, 'handCannon', this);
      return a;
    });
    Stage.cam.look=1670;
    yield* SceneKit.wait(this,0.78);
    this.solVolley=this.clock;
    for (const a of gunners) {
      a.inst.M = Puppet.solve(a.inst);
      const pt = Puppets.hand(a,'F');
      this.shots.push({x:pt.x+pt.f*pt.sc*60,y:pt.y-pt.sc*6,t:0});
    }
    cue('volley',0.96);
    this.group.forEach((a,i)=> {
      const mounted=a.def.family==='rider';
      if (a.solDown) return;
      a.walkTo(325-i*89,mounted?280:180);
      a.act=mounted?'rideWalk':'spearWalk';
    });
    this.riderGo=true;this.rider.visible=true;this.rider.face(-1);this.rider.act='rideWalk';
    yield* SceneKit.wait(this,4.5);
  };

  function equip(a,item) {
    const prop=Stage.actor(item,{x:a.x,y:a.y,z:a.z+0.5});
    prop.holder=a;a.carry=item;
  }
  function attachSilhouette(a, item, scene) {
    const draw = (ctx) => {
      const gun = item === 'handCannon';
      const shield = item === 'shield';
      const pt = gun ? Puppets.hand(a,'F') : shield ? Puppets.hand(a,'B') : Puppets.pointOf(a,'body',-9,-34);
      if (!pt || a.visible === false) return;
      ctx.save();
      ctx.translate(pt.x,pt.y); ctx.scale(pt.f*pt.sc,pt.sc);
      ctx.lineCap='round'; ctx.lineJoin='round'; ctx.globalCompositeOperation='multiply';
      if (shield || item === 'quiver') {
        ctx.strokeStyle='#463020'; ctx.lineWidth=2.5;
        if (shield) {
          ctx.fillStyle='#875835'; ctx.beginPath(); ctx.ellipse(3,10,35,39,0,0,2*Math.PI);ctx.fill();ctx.stroke();
          ctx.strokeStyle='#c39c58';ctx.beginPath();ctx.ellipse(3,10,29,33,0,0,2*Math.PI);ctx.stroke();
          ctx.fillStyle='#c39c58';ctx.beginPath();ctx.arc(3,10,7,0,2*Math.PI);ctx.fill();
        } else {
          ctx.rotate(0.27);ctx.fillStyle='#6f3f2c';ctx.fillRect(-15,-6,19,53);ctx.strokeRect(-15,-6,19,53);
          for (const x of [-12,-6,0]) {ctx.beginPath();ctx.moveTo(x,-4);ctx.lineTo(x,-31);ctx.stroke();}
        }
        ctx.restore();return;
      }
      ctx.strokeStyle='#423022'; ctx.lineWidth=8; ctx.beginPath();
      if (gun) { ctx.moveTo(-15,5); ctx.lineTo(60,-6); }
      else { ctx.moveTo(11,-12); ctx.quadraticCurveTo(-23,10,-54,43); }
      ctx.stroke();
      ctx.strokeStyle='#bf9660'; ctx.lineWidth=gun?5:3; ctx.beginPath();
      if (gun) { ctx.moveTo(3,2); ctx.lineTo(60,-6); }
      else { ctx.moveTo(-6,-9); ctx.lineTo(7,5); }
      ctx.stroke(); ctx.restore();
    };
    const prop = Stage.add('mid', {z:a.z+0.4, draw});
    if (scene) scene.layers.push(prop);
  }
  function retreat() {
    return [0,1,2].map(i=> {
      const mounted=i!==1;
      const a=Stage.actor(mounted?SolCast.rider:SolCast.enemy,{x:1930+i*210,y:Stage.GROUND-6+i*18,scale:0.79,act:mounted?'rideWalk':'spearWalk',z:31+i});
      a.walkTo(2900+i*150,75+i*13);
      return a;
    });
  }
  function pursue() {
    const x=Stage.P.gate.x,y=Stage.GROUND;
    const lead=Stage.actor(SolCast.command,{x,y:y+10,scale:0.88,act:'rideWalk',z:36});
    lead.walkTo(3060,213); equip(lead,'changmao'); attachSilhouette(lead,'saber');
    const foot=[0,1,2].map(i=> {
      const def=[SolCast.foot, SolCast.shield, SolCast.archer][i];
      const a=Stage.actor(def,{x:x-112-i*110,y:y+16+i*12,scale:0.78,act:i===0?'spearWalk':'walk',z:37+i});
      if (i===0) equip(a,'changmao');
      if (i===1) { attachSilhouette(a,'saber'); attachSilhouette(a,'shield'); }
      if (i===2) { equip(a,'gong'); attachSilhouette(a,'quiver'); }
      a.walkTo(3040-i*25,188-i*5);return a;
    });
    return [lead,...foot];
  }
  const start7=day7.start, end7=day7.end;
  day7.start=function() {
    start7.call(this);this.leader=null;this.solCues=0;this.solAuto=false;this.solStill=0;this.solLastX=null;
    this.solWorldWidth=Stage.WORLD;Stage.WORLD=3180;SET._brick=null;
  };
  day7.end=function() {
    this.leader=null;Stage.WORLD=this.solWorldWidth;SET._brick=null;end7.call(this);
  };
  day7.update=function(dt) {
    this.pt+=dt;
    if (this.phase==='report') {
      const player=Flow.player;
      if (Flow.near(this.lt.x,240)) this.lt.face(player.x>=this.lt.x?1:-1);
      // 甲 12-19 22:28：只写“报罗通”，看不出要走过去；站着不动 4 秒，守卒自己走到罗通身边说
      if (!this.solAuto && !Flow.near(this.lt.x,150) && !Flow.busy()) {
        this.solStill=Math.abs(player.x-(this.solLastX??player.x))<1?(this.solStill||0)+dt:0; this.solLastX=player.x;
        if (this.solStill>4) { this.solAuto=true; Flow.control=false; player.walkTo(this.lt.x+(player.x<this.lt.x?-110:110),CONFIG.walkSpeed*0.8); }
      }
      if (!Flow.near(this.lt.x,150) || Flow.busy()) return;
      Flow.prompt(this.lt,TEXT.day7.hint);
      if (!Keys.hit('act') && !(this.solAuto && !player.walk)) return;
      this.phase='talk';Flow.hint('');player.face(this.lt.x>=player.x?1:-1);
      Flow.lines(TEXT.day7.report,()=> {
        this.phase='open';this.pt=0;Flow.control=false;Stage.cam.look=1940;Sfx.play('gate');
        this.out=[];
      });
      return;
    }
    if (this.phase!=='open') return;
    Stage.gateOpen=U.clamp((this.pt-3)/4,0,1);
    if (this.pt>5.7 && !this.out.length) this.out=retreat();
    if (Stage.gateOpen>=1 && !this.leader) {
      const march=pursue();this.leader=march[0];this.out.push(...march);
      Stage.cam.look=null;Stage.cam.follow=this.leader;Stage.cam.bias=220;
    }
    if (this.out.some(a=>a.def.family==='rider' && a.moving)) {
      this.solCues-=dt;
      if (this.solCues<=0) { this.solCues=0.56;cue('hooves',0.68); }
    }
    if (this.pt>8.6 && !this.said1) { this.said1=true;Flow.caption(TEXT.day7.chase,'',5); }
    if (this.pt>14 && !this.said2) { this.said2=true;Flow.caption(TEXT.day7.end,'',4); }
    if (this.pt>18.5) Flow.next();
  };
})();
