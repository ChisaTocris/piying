/* Additive role variants used by the batches 2 and 3 preview. */
const SolCast = (() => {
  const red=[136,48,40,1], grey=[94,101,101,1], dark=[53,52,46,1], gold=[171,131,65,1];
  const blue=[55,95,101,1], brown=[99,77,57,1], wool=[207,197,171,1], skin=[194,143,96,1];
  const silhouette=[[-8,-103],[13,-100],[24,-84],[24,-31],[29,2],[30,43],[12,50],[-9,51],[-29,45],[-25,7],[-22,-37],[-24,-80]];
  function coat(color, armor, sash) {
    return { box:[-39,-108,78,167], draw(p) {
      p.shape(silhouette,color,{line:1.9});
      p.inside(silhouette,()=>{
        p.line([[-11,-102],[11,-83],[24,-74]],2,{color:dark});
        for(const x of [-18,-7,9,19]) p.line([[x,-16],[x*1.2,44]],0.9,{color:[50,35,30,0.52]});
        p.band([[-29,43],[0,48],[30,43]],3,dark,true);
      });
      if(sash) p.band([[-23,-30],[24,-33]],7,sash,true);
      if(!armor) return;
      const bottom = {command:23,spear:11,bow:-12,gun:2,shield:5}[armor];
      const plate = [[-19,-86],[-4,-92],[14,-86],[24,-76],[22,bottom],[0,bottom+4],[-23,bottom]];
      p.shape(plate,[52,57,59,1],{sharp:true,line:1.8});
      p.inside(plate,()=>{
        for(let y=-87,row=0;y<bottom;y+=11,row++) for(let x=-24+row%2*4;x<=25;x+=8) {
          p.shape([[x,y],[x+3,y+2],[x+4,y+6],[x+2,y+11],[x,y+14],[x-2,y+11],[x-4,y+6],[x-3,y+2]],grey,{line:0.65});
          p.line([[x-0.8,y+3],[x-1,y+9],[x,y+11]],0.7,{color:[186,184,168,1]});
        }
        for(let y=-84;y<bottom;y+=11) p.line([[-26,y],[26,y]],0.95,{color:[135,91,57,1]});
      },true);
      if(armor==='command') {
        p.band([[-22,-32],[23,-34]],6,gold,true);
      }
    }};
  }
  function sleeve(original,color,length,wide) {
    return {box:original.box,draw(p) {
      const outline=p.limb(length,wide?9:8,wide?7:5.5,0.4);
      p.shape(outline,color,{sharp:true,line:1.35});
      p.inside(outline,()=>{
        p.line([[0,6],[0,length-4]],0.9,{color:dark});
      },true);
    }};
  }
  function bareHead(old) {
    return Puppets.head({old,faceColor:skin,hair:old?wool:dark,beard:old?'short':null,beardColor:wool});
  }
  function variant(base,name,color,armor,head,sash) {
    const d={...base,name,parts:{...base.parts}};
    Object.defineProperty(d,'poses',{get:()=>base.poses});
    d.parts['身']=coat(color,armor,sash);
    d.parts['上臂']=sleeve(base.parts['上臂'],color,46,!!sash);
    d.parts['下臂']=sleeve(base.parts['下臂'],color,42,!!sash);
    if(head) d.parts['头']=head;
    return d;
  }
  const player=PUPPETS.shouzu, rider=PUPPETS.qima;
  const enemy=variant(PUPPETS.bubing,'solOiratFoot',blue,null);
  const enemyRider=variant(rider,'solOiratRider',[66,77,86,1],null);
  const foot=variant(player,'solMingSpear',red,'spear');
  const archer=variant(player,'solMingBow',red,'bow');
  const gunner=variant(player,'solMingGun',[151,56,44,1],'gun');
  const shield=variant(player,'solMingShield',red,'shield');
  const command=variant(rider,'solYangJun',red,'command',player.parts['头']);
  const elder=variant(player,'solElder',brown,null,bareHead(true),dark);
  const child=variant(player,'solChild',[132,107,66,1],null,bareHead(false),brown);
  function falling(ctx,a) { Puppet.draw(ctx,a.inst,a.x,a.y,a.facing,{scale:a.scale,alpha:a.alpha,fall:a.solFall||0,flash:a.solFlash||0,rodShow:a.rodShow,rodsUp:a.rodsUp}); }
  [player,PUPPETS.laojun,PUPPETS.junshi].forEach(d=>{
    d.parts['身']=coat(red);
    d.parts['上臂']=sleeve(d.parts['上臂'],red,46,false);
    d.parts['下臂']=sleeve(d.parts['下臂'],red,42,false);
    d._rev=(d._rev||0)+1;
  });
  archer.draw=falling; foot.draw=falling; gunner.draw=falling; shield.draw=falling;
  const enemyDraw=enemy.draw;
  enemy.draw=function(ctx,a,now,light){if(a.solFall>0) falling(ctx,a); else enemyDraw.call(this,ctx,a,now,light);};

  // 拉满弓的姿势：deg = 箭往前下方压多少度（0 平射，往关下射 15～60）。
  // 角度规矩（engine/puppet.js 的 solve）：胳膊 0 = 顺着身子往下垂，90 = 往前平伸；身子前倾 b 度时，胳膊的实际方向 = armF1 − b。
  // 前手直直推弓，顺着箭的方向；后手把弦拉到脸边（前肩往上一点、靠后一点），用两节胳膊（上臂 46、小臂 42）反着算出肘和手。
  function aimPose(deg) {
    const b = 9, th = 90 - deg;                                   // th = 前手的实际方向（从往下垂算起）
    const r = U.rad(th), d = [Math.sin(r), Math.cos(r)];          // 箭的方向（x 往前，y 往下）
    const up = [Math.cos(r), -Math.sin(r)];                       // 和箭垂直、朝上
    const rb = U.rad(b), off = [7 * Math.cos(rb) + 2 * Math.sin(rb), 7 * Math.sin(rb) - 2 * Math.cos(rb)];   // 后肩比前肩靠后 7、低 2（随身子转）
    const v = [up[0] * 15 + d[0] * 6 + off[0], up[1] * 15 + d[1] * 6 + off[1]];   // 脸边那一点，从后肩量
    const L1 = 46, L2 = 42, D = U.clamp(Math.hypot(v[0], v[1]), L1 - L2 + 1, L1 + L2 - 1);
    const pv = Math.atan2(v[0], v[1]), al = Math.acos(U.clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1));
    let p1 = pv + al, p2 = pv - al;                               // 两种折法，挑肘朝后的那一种
    if (Math.sin(p2) < Math.sin(p1)) p1 = p2;
    const e = [L1 * Math.sin(p1), L1 * Math.cos(p1)];
    const pf = Math.atan2(v[0] - e[0], v[1] - e[1]);
    const deg1 = p1 * 180 / Math.PI, deg2 = pf * 180 / Math.PI;
    let bend = deg2 - deg1; while (bend > 180) bend -= 360; while (bend < -180) bend += 360;
    return { body: b, head: 4 + deg * 0.15, armF1: th + b, armF2: 2, armB1: deg1 + b, armB2: bend };
  }
  const baseMotion = Motion.step;
  const walkingActs = new Set(['walk','carry','spearWalk','stride','charge','stand']);
  Motion.step = function(actor, dt) {
    baseMotion.call(this, actor, dt);
    if (!['day1','night','day7'].includes(Flow.name)) return;
    const inst = actor.inst, state = actor._mo;
    if (!inst || !state || actor.def.prop || actor.def.family === 'rider') return;
    const pose = inst.target;
    // 拉弓（城头弓手，演绎）：solAim 0→1 拉开，1 = 拉满；松手时 solAim 回 0，姿势再停一下才收（solPoseW 慢慢退）
    const aimWant = actor.solDown ? 0 : ((actor.solAim || 0) > 0 || (actor.solHold || 0) > 0 ? 1 : 0);
    actor.solHold = Math.max(0, (actor.solHold || 0) - dt);
    actor.solPoseW = (actor.solPoseW || 0) + (aimWant - (actor.solPoseW || 0)) * Math.min(1, dt * (aimWant ? 9 : 5));
    const w = actor.solPoseW;
    if (w > 0.001) {
      const A = aimPose(actor.solAimDeg || 30);
      for (const j in A) pose[j] = pose[j] + (A[j] - pose[j]) * w;
      actor._propAngle = (actor._propAngle || 0) * (1 - w) + (actor.solAimDeg || 30) * w;   // 弓跟着往关下压
    }
    if (!actor.moving || !walkingActs.has(actor.act)) { state.solSwing = null; return; }
    const swing = state.solSwing || (state.solSwing = {angle:inst.cur.legF1, velocity:0});
    const pulse = Math.sin(state.ph || 0);
    pose.body += 4.5 * pulse; pose.armF1 -= 4 * pulse; pose.armB1 += 5 * pulse;
    const drive = (actor.carry === 'tong' ? 12 : 19) * pulse + 0.30 * (pose.body - inst.cur.body);
    swing.velocity += (220 * (drive - swing.angle) - 18 * swing.velocity) * dt;
    swing.angle += swing.velocity * dt;
    pose.legF1 = swing.angle; pose.legB1 = -swing.angle;
    pose.legF2 = -Math.max(0,swing.velocity) * 0.074; pose.legB2 = Math.min(0,swing.velocity) * 0.074;
  };
  return {archer,gunner,foot,shield,command,elder,child,enemy,rider:enemyRider};
})();
