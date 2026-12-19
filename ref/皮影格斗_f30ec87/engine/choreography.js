// 关键姿势编排：每一段有独立的重心、手臂动作与兵器朝向，可按时间直接求值。
const ShadowChoreo=(()=>{
const K=(body,armF1,armF2,weapon,legF1=30,legF2=-26,armB1=-35)=>({body,head:-body*.45,armF1,armF2,weapon,armB1,armB2:40,legF1,legF2,legB1:-25,legB2:-9});
const poses={
 salute:K(-4,25,65,90,18,-12,15),coil:K(-21,-35,105,155,40,-50,-55),
 thrust:K(24,93,-12,0,58,-54,-65),retract:K(-8,38,100,-80,24,-30,15),
 rise:K(-12,154,-28,-15,60,-88,55),sweep:K(21,120,-50,55,44,-40,-70),
 low:K(32,45,12,44,62,-65,-42),overhead:K(-18,172,-40,-8,22,-25,100),
 chop:K(32,75,8,35,52,-55,-65),cross:K(12,125,-35,-65,40,-35,100),
 open:K(-8,100,65,80,25,-20,90),turn:K(-23,-40,120,-115,42,-55,130),
 backhand:K(16,135,-30,-10,42,-40,100),cast:K(8,85,15,80,35,-26,80),
 crush:K(35,50,-15,25,65,-72,-70),float:K(-8,145,45,-40,65,-90,100),
 finish:K(-5,45,75,110,23,-16,-15),draw:K(-20,-10,115,-90,32,-40,25)
};
const sequences={
 '弓':['draw','thrust','retract','cast','draw','cast'],
 '刀':['coil','sweep','retract','rise','overhead','chop'],
 '剑':['draw','thrust','low','rise','cross','thrust'],
 '枪':['retract','thrust','low','sweep','coil','thrust'],
 '戟':['coil','rise','turn','sweep','overhead','chop'],
 '扇':['open','backhand','turn','cast','float','open'],
 '轮':['coil','cast','turn','cross','float','cast'],
 '锤':['low','rise','retract','sweep','overhead','crush'],
 '双刃':['draw','cross','turn','backhand','coil','cross'],
 '鞭':['coil','cast','turn','backhand','open','sweep'],
 '斧':['coil','sweep','low','rise','overhead','crush'],
 '杖':['salute','cast','turn','open','float','crush']};
const times=[0,.55,.94,1.16,1.48,1.83,2.13,2.48,2.85,3.2,3.68,3.95,4.2,4.65,5.8];
const clamp=x=>Math.max(0,Math.min(1,x));
// 李白的独立身法与剑路：藏锋、进刺、斜撩、掠步、落剑、背剑。
const libaiFrames=[
[0,330,568,K(-3,12,85,105,14,-9,18)],
[.65,330,568,K(-6,8,96,100,18,-16,30)],
[.96,302,568,K(-14,-20,100,-42,35,-40,38)],
[1.18,520,563,K(17,88,-5,20,43,-40,-52)],
[1.43,586,568,K(10,100,-25,32,35,-30,-30)],
[1.78,540,568,K(-12,48,76,-45,26,-32,65)],
[2.12,700,536,K(8,140,-25,73,45,-58,75)],
[2.42,744,562,K(15,125,-35,88,37,-30,40)],
[2.74,672,558,K(-18,-18,105,-50,32,-38,68)],
[3.0,778,558,K(14,92,-12,32,40,-37,-55)],
[3.38,698,528,K(-10,155,-35,70,42,-62,90)],
[3.78,730,506,K(-8,165,-35,65,47,-65,80)],
[4.06,884,568,K(23,76,4,37,48,-44,-58)],
[4.36,906,568,K(12,94,-18,32,36,-28,-30)],
[4.8,840,568,K(-5,22,90,135,18,-12,35)],
[5.8,840,568,K(-3,18,85,140,16,-10,32)]
];
function authored(frames,sec){let i=0;while(i<frames.length-2&&sec>frames[i+1][0])i++;const a=frames[i],b=frames[i+1];let q=clamp((sec-a[0])/(b[0]-a[0]));q=q*q*(3-2*q);const pose={};for(const j of JOINT_NAMES)pose[j]=(a[3][j]||0)+((b[3][j]||0)-(a[3][j]||0))*q;return {pose,x:a[1]+(b[1]-a[1])*q,y:a[2]+(b[2]-a[2])*q,phase:i};}
function archer(def,sec){const fire=sec<1.6?1.27:sec<2.5?2.12:sec<3.4?2.96:4.06;const pull=clamp(1-Math.abs(sec-(fire-.18))/.3),release=sec>=fire&&sec<fire+.2;const pose=Object.assign({},Puppet.pose(def,'idle'));pose.body=3-pull*5;pose.armF1=78;pose.armF2=6;pose.armB1=release?72:52;pose.armB2=release?-22:-67;pose.weapon=pose.body-pose.armF1-pose.armF2;return {pose,x:330+(sec>4.4?-20:0),y:568,phase:Math.floor(sec*3)};}
function sample(def,sec){if(def.id==='libai')return authored(libaiFrames,sec);if(def.id==='huangzhong')return archer(def,sec);const weapon=ShadowArt.profiles[def.id][0],seq=def.id==='libai'?['draw','low','retract','rise','float','thrust']:sequences[weapon],heavy=['刀','锤','斧','戟'].includes(weapon),grace=['扇','杖','鞭'].includes(weapon);
const names=['salute','salute',seq[0],seq[1],seq[1],seq[2],seq[3],seq[3],seq[4],seq[4],seq[4],seq[5],seq[5],'finish','finish'];
const xs=[320,320,300,570,610,520,720,760,650,610,590,840,885,830,830];
const lifts=[0,0,0,0,0,grace?55:0,grace?90:15,0,heavy?0:45,heavy?20:70,heavy?115:120,heavy?80:35,0,0,0];
let i=0;while(i<times.length-2&&sec>times[i+1])i++;let q=clamp((sec-times[i])/(times[i+1]-times[i]));const attack=[2,5,10].includes(i);q=attack?1-Math.pow(1-q,4):q*q*(3-2*q);
const a=Object.assign({},Puppet.pose(def,'idle'),poses[names[i]]),b=Object.assign({},Puppet.pose(def,'idle'),poses[names[i+1]]),pose={};
for(const j of JOINT_NAMES){const lag=j==='weapon'?.12:j==='head'?.07:0,qq=clamp((q-lag)/(1-lag));pose[j]=a[j]+(b[j]-a[j])*qq;}
// 轻身武器多抬肘，重武器压低重心；每名角色仍保留尺寸与风格差异。
if(grace){pose.armB2+=15;pose.head-=5;}if(heavy)pose.body+=2;
return {pose,x:xs[i]+(xs[i+1]-xs[i])*q,y:568-lifts[i]-(lifts[i+1]-lifts[i])*q,phase:i};}
function place(scene,sec,dir){const s=sample(scene.caster.def,sec);return {...s,x:dir>0?s.x:1280-s.x};}
function tip(scene,sec,dir){const s=place(scene,sec,dir),d=scene.caster.def,inst={def:d,cur:s.pose};const anchors={goujian:[0,145],guanyu:[0,190],zhaoyun:[0,214],lvbu:[0,208],zhugeliang:[60,100],liubei:[19,162],zhangfei:[0,225],libai:[0,178],dianwei:[34,120],taishici:[19,170],huangzhong:[85,0],hanxin:[0,178]};const anchor=anchors[d.id];const p=Puppet.pointOf(inst,'weapon',anchor[0],anchor[1],0,0,1);return [s.x+p[0]*1.18*dir,s.y+p[1]*1.18];}
return {sample,place,tip,times};
})();
// 笔锋、飞白、墨屑与烟尘均由实际动作取样驱动，不使用固定圆环或规则放射图案。
const ShadowBrush=(()=>{
const noise=n=>(Math.sin(n*127.1+31.7)*43758.5453)%1;
function stroke(c,pts,width,color,alpha=1){if(pts.length<3)return;c.save();c.globalAlpha=alpha;c.fillStyle=color;c.beginPath();for(const side of [1,-1])for(let k=0;k<pts.length;k++){const i=side>0?k:pts.length-1-k,p=pts[i],a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],ang=Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI/2;const u=i/(pts.length-1),w=width*Math.pow(Math.sin(Math.PI*u),.65)*(1+.18*Math.sin(i*3.7));c.lineTo(p[0]+Math.cos(ang)*w*side,p[1]+Math.sin(ang)*w*side);}c.closePath();c.fill();c.restore();}
function cloud(c,x,y,r,t,color,alpha){c.save();c.globalAlpha=alpha;for(let i=0;i<8;i++){const xx=x+Math.sin(i*4.7)*r*.7+t*(i-3)*8,yy=y+Math.cos(i*3.1)*r*.3-t*18;const rr=r*(.35+(i%3)*.11);const g=c.createRadialGradient(xx,yy,0,xx,yy,rr);g.addColorStop(0,color);g.addColorStop(1,'rgba(38,24,15,0)');c.fillStyle=g;c.fillRect(xx-rr,yy-rr,rr*2,rr*2);}c.restore();}
function draw(c,scene,t,dir){const color=ShadowArt.profiles[scene.caster.def.id][1],heavy=['刀','锤','斧','戟'].includes(ShadowArt.profiles[scene.caster.def.id][0]);
for(const [start,end] of [[.98,1.45],[1.86,2.36],[2.64,3.02],[3.73,4.28]]){if(t<start||t>end+.35)continue;const endSample=Math.min(t,end),begin=Math.max(start,endSample-.42),fade=t>end?Math.max(0,1-(t-end)/.35):1,pts=[];for(let i=0;i<30;i++)pts.push(ShadowChoreo.tip(scene,begin+(endSample-begin)*i/29,dir));
const g=c.createLinearGradient(pts[0][0],pts[0][1],pts[29][0]+.01,pts[29][1]);g.addColorStop(0,'rgba(155,111,60,0)');g.addColorStop(.5,color);g.addColorStop(1,'#ffeec5');
stroke(c,pts,(heavy?48:29)*(start>3?1.35:1),g,fade*.65);stroke(c,pts,heavy?13:8,'#f9e5b7',fade*.8);
// 细飞白故意错开，像皮纸上的不连续刷痕。
for(let j=0;j<4;j++){const fine=pts.slice(4+j*2,25+j).map((p,i)=>[p[0]+Math.sin(i*.6+j)*4,p[1]+j*3-5]);stroke(c,fine,1.2,color,fade*.45);}
const tip=pts[pts.length-1];const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));for(let j=5;j<pts.length;j+=7)cloud(c,pts[j][0],pts[j][1],38+(start>3?30:0),t-start,'rgba('+rgb.join(',')+',.25)',fade*.35);for(let i=0;i<16;i++){const u=i/16,jitter=noise(i+start)*40;const x=tip[0]-dir*(u*95+jitter),y=tip[1]+Math.sin(i*6.4)*(15+u*48);c.save();c.globalAlpha=fade*(1-u)*.6;c.fillStyle=i%3?color:'#f7ddb0';c.translate(x,y);c.rotate(i*2.1);c.beginPath();c.moveTo(-8,0);c.quadraticCurveTo(-2,-3,6,0);c.quadraticCurveTo(-1,2,-8,0);c.fill();c.restore();}
}
// 衣袖与脚步扬起的尘雾沿地面扩散。
const s=ShadowChoreo.place(scene,t,dir);cloud(c,s.x-dir*45,578,80,t%1.1,'rgba(157,118,74,.35)',.5);
if(t>3.94){const dt=t-3.94,fade=Math.max(0,1-dt/1.1),x=dir>0?930:350;cloud(c,x,550,100+dt*125,dt,'rgba(185,144,91,.6)',fade*.65);for(let i=0;i<30;i++){const a=noise(i+5)*3.8,vel=90+Math.abs(noise(i+17))*210;const xx=x+dir*Math.cos(a)*vel*dt,yy=385+Math.sin(a)*vel*dt+120*dt*dt;c.save();c.globalAlpha=fade*(.3+Math.abs(noise(i))*.6);c.fillStyle=i%4?color:'#f6e2b9';c.translate(xx,yy);c.rotate(i+dt*2);c.beginPath();c.moveTo(-3-i%4,-1);c.lineTo(4,-2);c.lineTo(2,2+i%3);c.closePath();c.fill();c.restore();}}
}
return {draw,cloud};
})();
