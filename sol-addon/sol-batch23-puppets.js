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
      const bottom = {command:23,spear:11,bow:-12,gun:2}[armor];
      const plate = [[-19,-86],[-4,-92],[14,-86],[24,-76],[22,bottom],[0,bottom+4],[-23,bottom]];
      p.shape(plate,armor==='command'?[113,100,73,1]:grey,{sharp:true,line:1.8});
      p.inside(plate,()=>{
        for(let y=-84;y<=bottom;y+=8) for(let x=-24+(y%16===4?4:0);x<=24;x+=8)
          p.line([[x,y],[x+1,y+4],[x+4,y+6],[x+7,y+4],[x+8,y]],0.9,{color:dark});
      },true);
      if(armor==='command') {
        p.shape([[-35,-79],[-20,-88],[-8,-79],[-10,-66],[-34,-61]],gold,{line:1.4});
        p.band([[-22,-32],[23,-34]],6,gold,true);
      }
    }};
  }
  function sleeve(original,color,length,wide,armored) {
    return {box:original.box,draw(p) {
      const outline=p.limb(length,wide?9:8,wide?7:5.5,0.4);
      p.shape(outline,color,{sharp:true,line:1.35});
      p.inside(outline,()=>{
        p.line([[0,6],[0,length-4]],0.9,{color:dark});
        if(armored) for(let y=7;y<=25;y+=5) p.band([[-8,y],[8,y+1]],3.5,grey);
      },true);
    }};
  }
  function bareHead(old) {
    return {scale:1.25,box:[-36,-86,76,115],draw(p) {
      p.shape([[-20,-52],[-22,-37],[-18,-16],[-8,-5],[3,-6],[13,-12],[17,-22],[24,-27],[17,-32],[14,-48],[5,-59]],skin,{line:1.65});
      const hair=old?wool:dark;
      p.shape([[-24,-27],[-28,-46],[-21,-61],[-7,-68],[8,-65],[17,-52],[7,-45],[-4,-49],[-10,-37],[-17,-27]],hair,{line:1.5});
      p.shape([[-20,-63],[-27,-73],[-20,-78],[-13,-72],[-12,-64]],hair,{line:1.2});
      p.line([[5,-34],[13,-35]],1.6,{color:dark}); p.line([[10,-20],[16,-20]],1,{color:dark});
      if(old) p.shape([[-5,-18],[5,-16],[17,-20],[11,-5],[3,9],[-7,0]],wool,{line:1.3});
    }};
  }
  function variant(base,name,color,armor,head,sash) {
    const d={...base,name,parts:{...base.parts}};
    Object.defineProperty(d,'poses',{get:()=>base.poses});
    d.parts['身']=coat(color,armor,sash);
    d.parts['上臂']=sleeve(base.parts['上臂'],color,46,!!sash,armor==='command'||armor==='spear');
    d.parts['下臂']=sleeve(base.parts['下臂'],color,42,!!sash,false);
    if(head) d.parts['头']=head;
    return d;
  }
  const player=PUPPETS.shouzu, rider=PUPPETS.qima;
  const enemy=variant(PUPPETS.bubing,'solOiratFoot',blue,null);
  const enemyRider=variant(rider,'solOiratRider',[66,77,86,1],null);
  const foot=variant(player,'solMingSpear',red,'spear');
  const archer=variant(player,'solMingBow',red,'bow');
  const gunner=variant(player,'solMingGun',[151,56,44,1],'gun');
  const command=variant(rider,'solYangJun',red,'command',player.parts['头']);
  const elder=variant(player,'solElder',brown,null,bareHead(true),dark);
  const child=variant(player,'solChild',[132,107,66,1],null,bareHead(false),brown);
  function falling(ctx,a) { Puppet.draw(ctx,a.inst,a.x,a.y,a.facing,{scale:a.scale,alpha:a.alpha,fall:a.solFall||0,flash:a.solFlash||0,rodShow:a.rodShow}); }
  [player,PUPPETS.laojun,PUPPETS.junshi].forEach(d=>{d.parts['身']=coat(red);d._rev=(d._rev||0)+1;});
  archer.draw=falling; foot.draw=falling; gunner.draw=falling;
  const enemyDraw=enemy.draw;
  enemy.draw=function(ctx,a,now,light){if(a.solFall>0) falling(ctx,a); else enemyDraw.call(this,ctx,a,now,light);};
  const horseDraw=rider.draw;
  function mounted(ctx,a,now,light) {
    if(!(a.solFall>0)) return horseDraw.call(this,ctx,a,now,light);
    ctx.save();ctx.translate(a.x,a.y);ctx.rotate(-a.facing*0.47*a.solFall);ctx.scale(1,1-0.57*a.solFall);ctx.translate(-a.x,-a.y);
    try {horseDraw.call(this,ctx,a,now,light);} finally {ctx.restore();}
  }
  enemyRider.draw=mounted;command.draw=mounted;LOOK.bodyRod=false;

  const baseMotion = Motion.step;
  const walkingActs = new Set(['walk','carry','spearWalk','stride','charge','stand']);
  Motion.step = function(actor, dt) {
    baseMotion.call(this, actor, dt);
    if (!['day1','night','day7'].includes(Flow.name)) return;
    const inst = actor.inst, state = actor._mo;
    if (!inst || !state || actor.def.prop || actor.def.family === 'rider') return;
    const pose = inst.target, pull = actor.solDraw || 0;
    if (pull > 0 && !actor.solDown) {
      const tension = Math.sin(Math.PI * U.clamp(pull / 0.24, 0, 1));
      pose.armB1 -= 22 * tension; pose.armB2 += 35 * tension; pose.body -= 5 * tension;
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
  return {archer,gunner,foot,command,elder,child,enemy,rider:enemyRider};
})();
