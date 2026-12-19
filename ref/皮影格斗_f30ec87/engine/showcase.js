// 戏台式阵列选人：两侧立像、中央十二枚皮影签。
(function(){
const S=SelectScreen.prototype;
S.px=i=>i?1080:200;
S.zones=function(){if(this.readyT>=0)return[];const z=[{id:'back',x:30,y:25,w:140,h:45}];
for(let p=0;p<2;p++) {z.push({id:'side:'+p,side:p,x:p?892:20,y:122,w:368,h:60});
if(!this.done[p]){z.push({id:'next:'+p,i:p,dir:1,x:p?1170:338,y:548,w:40,h:40});z.push({id:'pick:'+p,i:p,x:p?965:95,y:602,w:220,h:50});}}
const p=this.focus||0;if(!this.done[p])for(let k=0;k<Roster.list.length;k++)z.push({id:'cell:'+p+':'+k,i:p,k,x:416+k%4*114,y:182+Math.floor(k/4)*116,w:106,h:108});return z;};
S.pick=function(p){this.done[p]=true;this.focus=1-p;Sound.drum(.6);};
S.update=function(){this.t++;if(this.readyT>=0){if(++this.readyT>=U.ticks(.8))this.start();return;}const click=UI.clicked(this.zones());if(click){if(click.id==='back'){Game.go(new TitleScreen());return;}if(click.side!==undefined){this.focus=click.side;this.done[click.side]=false;}else if(click.dir){this.change(click.i,click.dir);}else if(click.k!==undefined){this.cur[click.i]=click.k;this.refresh(click.i);Sound.drum(.25);}else this.pick(click.i);}
for(const e of Input.takeMenuEvents()){if(e.action==='back'){Game.go(new TitleScreen());return;}const p=this.mode==='single'?(this.focus||0):e.player;if(p<0||this.done[p])continue;const step={left:-1,right:1,up:-4,down:4}[e.action];if(step){this.cur[p]=(this.cur[p]+step+Roster.list.length)%Roster.list.length;this.refresh(p);}if(e.action==='ok')this.pick(p);}
if(this.done[0]&&this.done[1]){this.readyT=0;}this.puppets.forEach((p,i)=>breathe(p,this.t,i*2));};
S.draw=function(ctx){THEME.drawStage(ctx,this.t);ctx.fillStyle='rgba(28,12,8,.88)';ctx.fillRect(0,0,1280,118);ctx.fillRect(0,674,1280,46);U.text(ctx,'皮 影 · 点 将',640,48,38,'#efd3a0',{bold:true});U.text(ctx,'十二影客  /  一幕交锋',640,89,18,'#bc9564');U.text(ctx,'◀ 回首页',95,45,20,'#efd3a0');
for(let i=0;i<2;i++){const d=Roster.list[this.cur[i]],x=this.px(i);ctx.save();ctx.beginPath();ctx.rect(i?892:20,120,368,470);ctx.clip();Puppet.draw(ctx,this.puppets[i],x,564,i?-1:1,{scale:1.3,alt:i&&this.cur[0]===this.cur[1]});ctx.restore();UI.button(ctx,{x:x-150,y:128,w:300,h:44},i?'选择对手 · '+(this.mode==='single'?'电脑':'2P'):'选择我方 · 1P',(this.focus||0)===i,{size:21});U.text(ctx,d.name,x,578,30,'#482619',{bold:true});const z={x:x-110,y:602,w:220,h:50};UI.button(ctx,z,this.done[i]?'已落印':this.human(i)?'落印 · 选定':'候场',this.done[i],{size:24});}
for(let k=0;k<Roster.list.length;k++){const x=416+k%4*114,y=182+Math.floor(k/4)*116,d=Roster.list[k],a=this.cur[0]===k,b=this.cur[1]===k;ctx.fillStyle=a?'#a43a28':b?'#315d63':'rgba(69,39,23,.92)';ctx.fillRect(x,y,106,108);ctx.strokeStyle=a||b?'#f5d38a':'#a8834b';ctx.lineWidth=a||b?3:1;ctx.strokeRect(x+3,y+3,100,102);ctx.save();ctx.beginPath();ctx.rect(x+5,y+5,96,74);ctx.clip();const pp=d._portrait||(d._portrait=Puppet.create(d));Puppet.snap(pp,'idle');Puppet.draw(ctx,pp,x+46,y+153,1,{scale:.5,mode:'source-over'});ctx.restore();U.text(ctx,d.name,x+53,y+88,21,'#f7e3be',{bold:true});if(a||b)U.text(ctx,(a?'1P':'')+(a&&b?' / ':'')+(b?'2P':''),x+53,y+14,13,'#ffe5a3',{bold:true});}
U.text(ctx,'先点左右标题切换选人侧 · 点击影签选人 · 两侧分别落印开戏',640,698,17,'#d6b584');if(this.readyT>=0){ctx.fillStyle='rgba(25,8,3,.5)';ctx.fillRect(0,0,1280,720);HUD.bigText(ctx,'开 戏',350,110,U.easeOut(this.readyT/8),'#a8201a');}};
})();
