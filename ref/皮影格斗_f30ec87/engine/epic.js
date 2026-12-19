// game-feel: 一次性命中事件、视觉停帧、衰减震动，始终独立于伤害模拟。
(function(){
const themes={guanyu:['龙','#76b46a'],goujian:['剑','#d5ad62'],zhaoyun:['凤','#ed6537'],lvbu:['潮','#4dbbce'],zhugeliang:['花','#d4a5df'],liubei:['日','#f5b93b'],zhangfei:['岩','#b7a47a'],libai:['雪','#b4e7ea'],dianwei:['雷','#bd94ff'],taishici:['蛇','#81c966'],huangzhong:['焰','#fa6c36'],hanxin:['鹿','#e7d09a']};
const clamp=x=>Math.max(0,Math.min(1,x)),out=x=>1-Math.pow(1-clamp(x),3);
const update=UltScene.prototype.update;
UltScene.prototype.update=function(){const done=update.call(this);/* 合并时去掉：这里原来在第 36、77 帧放风声、鼓和锣（只在播大招视频时走到这里，视频自己有声音） */return done;};
function stroke(c,color,width,points){c.strokeStyle=color;c.lineWidth=width;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();}
function motif(c,type,color,t){
 c.save();c.strokeStyle=color;c.fillStyle=color;c.lineCap='round';c.lineJoin='round';
 if(type==='龙'||type==='蛇'||type==='凤'||type==='鹿'){
  const dragon=type==='龙'||type==='蛇',pts=[];
  for(let i=0;i<90;i++){const x=120+i*11,y=330+Math.sin(i*.075+t*1.4)*100;pts.push([x,y]);}
  if(dragon){stroke(c,'#15170d',50,pts);stroke(c,color,37,pts);stroke(c,'#f7dc9b',2,pts);for(let i=6;i<86;i+=4){const [x,y]=pts[i];stroke(c,'#f6d99a',2,[[x-10,y-14],[x,y],[x-10,y+14]]);}for(let i=10;i<82;i+=5){const [x,y]=pts[i];c.fillStyle=color;c.beginPath();c.moveTo(x-18,y-18);c.lineTo(x-6,y-43);c.lineTo(x+17,y-19);c.closePath();c.fill();stroke(c,'#f5d691',1.5,[[x-18,y-18],[x-6,y-43],[x+17,y-19]]);}for(const i of [25,62]){const [x,y]=pts[i];stroke(c,color,12,[[x,y+5],[x-18,y+65],[x+17,y+83]]);for(let n=0;n<3;n++)stroke(c,'#f4d79b',3,[[x+12,y+78],[x+25+n*10,y+90],[x+33+n*10,y+76]]);}c.fillStyle=color;const [x,y]=pts[85];c.beginPath();c.moveTo(x-35,y);c.lineTo(x+48,y-22);c.lineTo(x+28,y+12);c.lineTo(x-5,y+28);c.closePath();c.fill();stroke(c,'#f6d99a',5,[[x,y-12],[x-30,y-65],[x+2,y-40],[x+15,y-75]]);c.fillStyle='#fff5ca';c.beginPath();c.arc(x+13,y-7,5,0,7);c.fill();stroke(c,'#1c1a0d',2,[[x+12,y-11],[x+16,y-3]]);stroke(c,'#f2d88a',2,[[x+28,y+9],[x+66,y+24],[x+90,y-5]]);stroke(c,'#f2d88a',2,[[x+22,y+16],[x+43,y+41],[x+72,y+40]]);for(let j=0;j<4;j++)stroke(c,'#f7e4ac',3,[[x+j*8,y+18],[x+j*8+4,y+26]]);}
  else {for(let side of [-1,1])for(let i=0;i<13;i++){const a=-.8+i*.1,x=640+side*(100+i*27),y=390-Math.sin(i*.13)*150;stroke(c,color,13-i*.5,[[640,390],[x,y],[x+side*70,y-100-i*3]]);}c.beginPath();c.ellipse(640,370,25,90,-.2,0,7);c.fill();stroke(c,color,12,[[640,295],[660,250],[690,230]]);if(type==='鹿'){stroke(c,color,5,[[660,250],[640,200],[610,190]]);stroke(c,color,5,[[660,250],[690,190],[720,180]]);}}
 }else if(type==='花'||type==='雪'){
  for(let i=0;i<30;i++){const a=i*2.4+t*.4,r=75+(i*37)%340,x=640+Math.cos(a)*r,y=340+Math.sin(a)*r*.6;c.save();c.translate(x,y);c.rotate(a+t);if(type==='花'){for(let k=0;k<5;k++){c.rotate(Math.PI*2/5);c.beginPath();c.ellipse(0,-13,7,19,0,0,7);c.fill();}}else{for(let k=0;k<6;k++){c.rotate(Math.PI/3);stroke(c,color,2,[[0,0],[0,-24],[-5,-16],[0,-19],[5,-16]]);}}c.restore();}
 }else if(type==='日'){for(let i=0;i<3;i++){c.lineWidth=3+i*3;c.beginPath();c.arc(640,330,120+i*35,0,7);c.stroke();}for(let i=0;i<24;i++){const a=i*Math.PI/12+t*.2;stroke(c,color,6,[[640+Math.cos(a)*200,330+Math.sin(a)*200],[640+Math.cos(a)*260,330+Math.sin(a)*260]]);}}
 else if(type==='雷'){for(let i=0;i<7;i++){const pts=[];for(let k=0;k<12;k++)pts.push([200+i*145+Math.sin(k*5+i+t*4)*32,90+k*50]);stroke(c,color,10,pts);stroke(c,'#fff3db',3,pts);}}
 else if(type==='潮'){for(let j=0;j<5;j++){const pts=[];for(let i=0;i<100;i++)pts.push([i*14,260+j*52+Math.sin(i*.12-t*3+j)*45]);stroke(c,color,10-j,pts);}}
 else if(type==='岩'){for(let i=0;i<10;i++){const x=150+i*110,y=540-(i%4)*60;c.beginPath();c.moveTo(x-65,y);c.lineTo(x-35,y-140);c.lineTo(x+10,y-180);c.lineTo(x+50,y);c.closePath();c.fill();stroke(c,'#eed7a0',2,[[x-35,y-140],[x+8,y-90],[x-9,y-30]]);}}
 else if(type==='焰'){for(let i=0;i<18;i++){const x=90+i*66,h=130+Math.sin(i*3+t*7)*80;c.beginPath();c.moveTo(x-35,560);c.bezierCurveTo(x-65,440,x+50,420,x,560-h);c.bezierCurveTo(x+110,430,x+50,530,x+35,560);c.fill();}}
 else {for(let i=0;i<12;i++){const x=170+i*85,y=180+(i%3)*50;stroke(c,color,5,[[x,y+230],[x,y],[x-12,y+25],[x+12,y+25],[x,y],[x,y+230]]);}}
 c.restore();
}
UltScene.prototype.draw=function(c){
 if(this.video){this.drawVideo(c);return;}
 const raw=this.t/CONFIG.fps, t=raw>=1.28&&raw<1.40?1.28:raw>=1.40?raw-.12:raw;
 const [type,color]=themes[this.caster.def.id]||['剑','#e2bd7b'];const dir=this.caster.x<=this.target.x?1:-1;
 const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const impact=raw>=1.28?Math.pow(1-clamp((raw-1.28)/.55),2):0;
 c.save();c.fillStyle='#130d0a';c.fillRect(0,0,1280,720);
 // 暖透光幕布、金色云纹与剧场横幅，不使用外来图片。
 const g=c.createRadialGradient(700,350,10,640,360,700);g.addColorStop(0,'#6b4525');g.addColorStop(.55,'#332218');g.addColorStop(1,'#130d0a');c.fillStyle=g;c.fillRect(0,45,1280,630);
 c.save();if(!reduced)c.translate(Math.sin(raw*83)*impact*24,Math.sin(raw*61)*impact*15);
 c.translate(640,360);const zoom=1+(reduced?0:impact*.055);c.scale(zoom,zoom);c.translate(-640,-360);
 c.save();c.globalAlpha=.15;for(let i=0;i<8;i++){c.strokeStyle='#e5bf7b';c.lineWidth=1;c.beginPath();c.ellipse(640,350,180+i*55,100+i*30,0,0,7);c.stroke();}c.restore();
 if(t<.62){
  // 横幅切入：放大的主角从幕侧推入，奥义题字由暗到明。
  const k=out(t/.4);this.api(c,t).pose('ult_hold',.3);Puppet.draw(c,this.puppet,330-(1-k)*300,800,dir,{scale:2.4,mode:'source-over'});
  c.fillStyle='rgba(10,5,3,.6)';c.beginPath();c.moveTo(620,90);c.lineTo(1280,90);c.lineTo(1280,620);c.lineTo(490,620);c.closePath();c.fill();
  U.text(c,this.caster.def.name,890,240,82,color,{bold:true});U.text(c,this.caster.def.ultName,880,350,49,'#f6dfb2',{bold:true});U.text(c,'奥 义 · 起 势',880,430,22,'#c8a475');
 }else{
  const k=out((t-.78)/.5);c.save();c.globalAlpha=Math.min(.28,(t-.62)*2);motif(c,type,color,t);c.restore();
  const sx=dir>0?250:1030,tx=dir>0?920:360,x=sx+(tx-sx)*k;
  if(!this.enemyPuppet)this.enemyPuppet=Puppet.create(this.target.def);
  Puppet.snap(this.enemyPuppet,t<1.28?'guard':'hurt');
  Puppet.draw(c,this.enemyPuppet,tx+dir*out((t-1.28)/.6)*125,570,-dir,{scale:1.1,mode:'source-over',alpha:t>2?clamp(3-t):.8,flash:impact*.6});
  this.api(c,t).pose(t<.94?'atk3_wind':t<1.42?'atk3_hit':t<1.85?'skill_hit':'win',t<.94?.2:.65);
  // 残影沿突进轨迹排列；不是重复粒子覆盖人物。
  if(t<1.5)for(let i=4;i>0;i--)Puppet.draw(c,this.puppet,x-dir*i*46,580,dir,{scale:1.22,alpha:(5-i)*.045,mode:'source-over'});
  Puppet.draw(c,this.puppet,x,580,dir,{scale:1.22,mode:'source-over'});
  if(t>.88&&t<2.05) ShadowArt.burst(c,this.caster.def.id,t-.88,tx-100*dir,350,dir,1.25);
  if(raw>=1.28&&raw<2.1){const dt=raw-1.28;c.save();c.globalCompositeOperation='lighter';for(let i=0;i<48;i++){const a=i*2.399,r=(70+i%8*28)*out(dt/.55),xx=tx+Math.cos(a)*r*1.8,yy=340+Math.sin(a)*r;c.globalAlpha=(1-clamp(dt/.82))*(.4+i%3*.2);stroke(c,i%3?color:'#fff5cd',1+i%3,[[xx,yy],[xx-Math.cos(a)*(12+i%7*8),yy-Math.sin(a)*20]]);}c.restore();}
 }
 // 冲击定格：短暂黑底剪影与墨色斩痕；只在命中帧触发。
 if(raw>=1.28&&raw<1.40&&!reduced){c.save();c.globalAlpha=.3;c.fillStyle='#f3dfb2';c.fillRect(0,60,1280,600);c.globalAlpha=1;stroke(c,'#160b07',38,[[120,610],[1150,100]]);stroke(c,color,9,[[100,635],[1180,80]]);c.restore();}
 if(t>1.8){const a=out((t-1.8)/.2);c.save();c.globalAlpha=a;c.fillStyle='rgba(15,8,4,.76)';c.fillRect(0,460,1280,145);U.text(c,this.caster.def.ultName,640,525,Math.min(76,500/this.caster.def.ultName.length),'#f7dfac',{bold:true,stroke:'#4b2414',strokeWidth:5});U.text(c,type+' · 破 阵',640,579,22,color,{bold:true});c.restore();}
 c.restore();c.fillStyle='#110a07';c.fillRect(0,0,1280,48);c.fillRect(0,672,1280,48);U.text(c,'秘 戏  /  '+this.caster.def.name,640,26,21,'#d8b477',{bold:true});c.strokeStyle='#98703a';c.strokeRect(12,56,1256,608);c.restore();
};
})();
