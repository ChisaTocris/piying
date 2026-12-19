// 十二影客：武器笔触、镂空金纹与身体发力顺序。
const ShadowArt = (()=>{
const profiles={goujian:['剑','#c5a45b',1],guanyu:['刀','#88b978',1.2],zhaoyun:['枪','#e5683b',.9],lvbu:['戟','#58b4bd',1.1],zhugeliang:['扇','#c58bbb',.8],liubei:['轮','#e9b34d',1],zhangfei:['锤','#b79b6b',1.4],libai:['剑','#a8d9d5',.85],dianwei:['双刃','#b99cde',.9],taishici:['鞭','#8bb66e',.95],huangzhong:['斧','#da7743',1.35],hanxin:['杖','#ddcc91',1]};
const clamp=x=>Math.max(0,Math.min(1,x));
function leaf(c,x,y,l,w,a,color){c.save();c.translate(x,y);c.rotate(a);c.fillStyle=color;c.beginPath();c.moveTo(-l,0);c.quadraticCurveTo(-l*.2,-w,l*.6,0);c.quadraticCurveTo(-l*.3,w,-l,0);c.fill();c.restore();}
function ribbon(c,pts,width,color){c.fillStyle=color;c.beginPath();for(let side of [1,-1])for(let k=0;k<pts.length;k++){const i=side===1?k:pts.length-1-k,p=pts[i],n=pts[Math.min(i+1,pts.length-1)],a=Math.atan2(n[1]-p[1],n[0]-p[0])+Math.PI/2,w=width*Math.pow(Math.sin(Math.PI*i/(pts.length-1)),.65);c.lineTo(p[0]+Math.cos(a)*w*side,p[1]+Math.sin(a)*w*side);}c.closePath();c.fill();}
function burst(c,id,t,x,y,dir,scale=1){const [weapon,color]=profiles[id]||profiles.goujian,q=clamp(t/.38),fade=1-clamp((t-.42)/.5);if(t<0||t>.92)return;c.save();c.translate(x,y);c.scale(dir*scale,scale);c.globalAlpha=fade;
const grad=c.createLinearGradient(-240,0,280,0);grad.addColorStop(0,'rgba(40,60,40,0)');grad.addColorStop(.4,color);grad.addColorStop(1,'#fff0ba');
if(weapon==='弓'){for(let j=0;j<4;j++){const x=-80+q*360-j*24,y=j*13-20;c.strokeStyle='#efd39a';c.lineWidth=2;c.beginPath();c.moveTo(x-70,y);c.lineTo(x,y);c.stroke();c.fillStyle='#fff0bb';c.beginPath();c.moveTo(x+10,y);c.lineTo(x-4,y-4);c.lineTo(x-2,y+4);c.closePath();c.fill();}}
else if(weapon==='枪'||weapon==='戟'||weapon==='剑'){
 const l=100+q*390;for(let j=2;j>=0;j--){const off=(j-1)*25;c.globalAlpha=fade*(j===1?.9:.3);ribbon(c,[[-220,off],[-110,off-8],[l*.45,off-5],[l,off]],j===1?23:11,grad);}
 c.globalAlpha=fade;leaf(c,l-15,0,90,19,0,'#fff5cc');
 if(weapon==='戟')for(let j of [-1,1]){const pts=[];for(let i=0;i<28;i++){const a=-1.4+i/27*2.5;pts.push([80+Math.cos(a)*l*.65,j*(Math.sin(a)*85+70)]);}ribbon(c,pts,15,color);}
}else if(weapon==='扇'){
 for(let j=0;j<9;j++){const a=-1.25+j*.29+q*.35;const r=140+q*170;c.save();c.rotate(a);const g=c.createLinearGradient(0,0,r,0);g.addColorStop(0,'rgba(180,120,170,0)');g.addColorStop(.75,color);g.addColorStop(1,'#f6d7bc');ribbon(c,[[0,0],[r*.4,-12],[r*.8,-20],[r,0]],24,g);for(let i=0;i<4;i++)leaf(c,r*.65+i*15,Math.sin(i*2)*13,9,4,i*.6,'#f8e7bb');c.restore();}
}else if(weapon==='轮'||weapon==='杖'){
 const r=90+q*180;c.save();c.rotate(q*1.1);for(let j=0;j<16;j++){const a=j*Math.PI/8;leaf(c,Math.cos(a)*r,Math.sin(a)*r,40,weapon==='轮'?12:23,a+Math.PI/2,grad);}for(let j=0;j<3;j++){c.strokeStyle=j===0?'#f5df9f':color;c.lineWidth=j===0?3:1;c.beginPath();c.arc(0,0,r-20-j*18,0,Math.PI*2);c.stroke();}c.restore();
}else if(weapon==='锤'){
 for(let j=0;j<12;j++){const a=j*Math.PI/6,r=q*230;leaf(c,Math.cos(a)*r,Math.sin(a)*r*.4,40+j%3*12,15,a,color);}const pts=[];for(let i=0;i<55;i++){const a=i/54*Math.PI*2;pts.push([Math.cos(a)*(80+q*200),110+Math.sin(a)*(20+q*45)]);}ribbon(c,pts,13,grad);
}else if(weapon==='鞭'){
 const pts=[];for(let i=0;i<70;i++){const u=i/69;pts.push([-210+u*620*q,Math.sin(u*8-q*3)*100*Math.sin(Math.PI*u)]);}ribbon(c,pts,21,grad);for(let j=0;j<14;j++){const u=j/13;leaf(c,-160+u*450*q,Math.sin(u*8-q*3)*70,18,8,u*5,color);}
}else{
 const repeats=weapon==='双刃'?2:1;for(let j=0;j<repeats;j++){c.save();c.rotate((j?-.8:.2)+(weapon==='斧'?.45:0));const r=190+q*150,start=-2.8,end=start+q*4.4,pts=[];for(let i=0;i<60;i++){const a=start+(end-start)*i/59;pts.push([Math.cos(a)*r,Math.sin(a)*r*.7]);}ribbon(c,pts,weapon==='斧'?57:40,grad);ribbon(c,pts.map(p=>[p[0]*1.035,p[1]*1.035]),3,'#fff0c4');c.restore();}
}
// 剪纸花叶和金箔碎屑沿发力方向剥离。
for(let i=0;i<18;i++){const a=i*2.399,r=(30+i%6*29)*q;leaf(c,90+Math.cos(a)*r,Math.sin(a)*r*.6,6+i%4*3,2+i%3,a+t*2,i%3?color:'#f4dfac');}
c.restore();}
return {profiles,burst,leaf};
})();
(function(){
// 为所有人物配置不同的站姿和整套发力姿势，保持原战斗时序和攻击判定。
for(const d of Roster.list){const [weapon,,weight]=ShadowArt.profiles[d.id],heavy=['刀','锤','斧','戟'].includes(weapon),grace=['扇','杖','鞭'].includes(weapon);d.motion={weight,grace};
for(const [name,p] of Object.entries(d.poses)){if(/wind/.test(name)){Object.assign(p,{body:heavy?-16:-9,head:5,armB1:-32,armB2:55,legF1:24,legF2:-30,legB1:-27,legB2:-10});}if(/hit/.test(name)){p.body=heavy?24:15;p.head=-8;p.armB1=grace?68:-50;p.armB2=grace?-18:28;p.legF1=heavy?48:35;p.legF2=heavy?-45:-30;p.legB1=-30;p.legB2=-8;}}
if(grace){d.poses.idle.armB1=28;d.poses.idle.armB2=65;d.poses.idle.head=-5;}d._poses={};}
// 二阶阻尼过渡：身躯先行，前臂和武器随后，回弹有界，平面皮影关节不拉伸。
Puppet.update=function(inst){inst.motionTick=(inst.motionTick||0)+1;inst.velocity=inst.velocity||{};const speed=inst.speed||.2;
for(const j of JOINT_NAMES){const lag=j==='weapon'?.7:j==='head'?.68:/arm.*2/.test(j)?.85:j==='body'?1.15:1;const stiffness=Math.min(.65,speed*lag*.9),damping=j==='weapon'?.6:.48;let v=((inst.velocity[j]||0)+(inst.target[j]-inst.cur[j])*stiffness)*damping;v=U.clamp(v,-28,28);inst.velocity[j]=v;inst.cur[j]+=v;}
};
const snap=Puppet.snap;Puppet.snap=function(inst,...args){snap.call(this,inst,...args);inst.velocity={};};
const next=Fighter.prototype.nextSeg;Fighter.prototype.nextSeg=function(){next.call(this);if(!this.move)return;const s=this.move.segs[this.seg];if(s&&s.phase==='recovery'){const hit=this.def.poses[this.move.segs[Math.max(0,this.seg-1)].pose]||{};Puppet.to(this.puppet,'idle',.18,{body:(hit.body||10)*.25,armF1:(hit.armF1||40)*.16,armB1:-12});}};
const draw=Fighter.prototype.draw;Fighter.prototype.draw=function(c){draw.call(this,c);if(this.def.ranged)return;if(this.state!=='move'||!this.move)return;const s=this.move.segs[this.seg];if(!s||!['active','recovery'].includes(s.phase))return;let t=this.segT/CONFIG.fps;if(s.phase==='recovery'){const prev=this.move.segs[this.seg-1];if(!prev||prev.phase!=='active')return;t+=prev.t;}c.save();ShadowArt.burst(c,this.def.id,t*2.4,this.x+this.facing*70*this.k,this.y-160*this.k,this.facing,this.k*.42);c.restore();};
})();
