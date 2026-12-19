// 历史人物的基础骨架；共享骨架契约，各有独立武器、招式节奏与奥义演出。
(function(){
const roles=[['zhaoyun','赵云','枪','长坂护主', '#ae3826',0],['lvbu','吕布','戟','辕门定戟','#277b89',1],['zhugeliang','诸葛亮','扇','八阵出师','#806b9d',2],['liubei','刘备','轮','汉昭烈阵','#bd8428',3],['zhangfei','张飞','锤','长坂拒敌','#5c6455',4],['libai','李白','剑','诗卷长歌','#79a9a6',5],['dianwei','典韦','双刃','宛城死战','#775b94',6],['taishici','太史慈','鞭','神亭交锋','#4f8054',7],['huangzhong','黄忠','斧','定军山鼓','#b45538',8],['hanxin','韩信','杖','背水决胜','#ae9c75',9]];
function clone(v){if(Array.isArray(v))return v.map(clone);if(v&&typeof v==='object'){const o={};for(const k in v)if(!k.startsWith('_'))o[k]=clone(v[k]);return o;}return v;}
roles.forEach(([id,name,weapon,ult,color,i])=>{
const d=clone(Roster.get(i%2?'guanyu':'goujian'));d.id=id;d.name=name;d.skillName=['流火突刺','逐浪','回风','日轮','撼岳','飞雪','惊雷','蛇舞','破阵','鹿鸣'][i];d.ultName=ult;
d.info={身份:'历史戏台演绎 · '+['武生','武净','旦角','神将','武丑'][i%5],武器:weapon,特点:['迅捷突进','长兵压制','回旋连击','爆发强攻','重击破阵'][i%5],技能:d.skillName,大招:ult};
d.palette={};d.alt=null;d.size.scale=0.9+(i%4)*0.055;d.size.bodyLen+=i%3*4;
const ink=[parseInt(color.slice(1,3),16),parseInt(color.slice(3,5),16),parseInt(color.slice(5),16),0.88];
for(const key of ['身','上臂','下臂','大腿']){const base=d.parts[key].draw;d.parts[key].draw=function(p){base(p);const b=d.parts[key].box;p.shape([[b[0]+3,b[1]+10],[b[0]+b[2]-3,b[1]+10],[b[0]+b[2]-6,b[1]+b[3]-6],[b[0]+6,b[1]+b[3]-6]],ink,{line:1.6});p.dots(p.lattice(b[0]+7,b[1]+16,b[0]+b[2]-7,b[1]+b[3]-10,8,11),1.7);};}
const oldHead=d.parts['头'].draw;d.parts['头'].draw=function(p){oldHead(p);p.shape([[-22,-46],[-22,-70-i%3*9],[-8,-58],[0,-86-i%2*14],[9,-58],[20,-72],[18,-46]],ink,{sharp:true});p.dots([[-14,-57],[0,-65],[13,-57]],2);};
d.parts['武器']={box:[-65,-110,130,310],draw(p){const gold=[219,178,91,.95],white=[249,235,186,.8];p.shape([[-3,-85],[3,-85],[3,130],[-3,130]],gold,{sharp:true});
if(i===2){for(let k=0;k<7;k++){const a=k*.34;p.shape([[0,10],[Math.cos(a)*85,10+Math.sin(a)*85],[Math.cos(a+.34)*85,10+Math.sin(a+.34)*85]],ink,{sharp:true});}}
else if(i===3){p.ellipse(0,125,48,48,ink);p.ellipse(0,125,31,31,white);}
else if(i===4){p.shape([[-46,85],[46,85],[46,137],[-46,137]],ink,{sharp:true});}
else if(i===7){p.line([[0,80],[30,105],[-25,140],[40,175],[-10,200]],9,{color:ink,smooth:true});}
else if(i===8){p.shape([[0,80],[-55,110],[-48,155],[0,135],[48,155],[55,110]],ink,{sharp:true});}
else {p.shape([[-5,110],[-24-i%3*4,145],[0,198-i%3*12],[24+i%2*8,145],[5,110]],white,{sharp:true});if(i===1)p.shape([[-4,120],[-42,100],[-35,148],[0,155]],ink,{sharp:true});}
p.dots([[0,30],[0,50],[0,70]],2);}};
d.stats.walkSpeed=220+i%5*17;d.stats.skillCooldown=4+i%3;d.poses.idle.armF1+=i*2;d.poses.idle.body=(i%3-1)*5;
for(const [key,m] of Object.entries(d.moves)){const segs=m.segs||[];for(const seg of segs){seg.t*=.87+i%4*.07;if(seg.hit){seg.hit.damage=Math.max(4,seg.hit.damage+(i%3-1));seg.hit.shake=key==='skill'?3:1.2;} } }
d.ult={damage:35,duration:3,textAt:2.0,bigText:ult,placeholder(A){const c=A.ctx,t=A.t;A.glow(640,370,500,.8);A.pose(t<.7?'ult_hold':t<1.7?'skill_hit':'win',.24);const x=380+Math.min(1,Math.max(0,(t-.7)/.6))*400;A.drawCaster(A.dir>0?x:1280-x,590,A.dir,{scale:1.2});c.save();c.strokeStyle=color;c.lineWidth=12;c.globalCompositeOperation='lighter';for(let k=0;k<8+i%4;k++){const a=k*Math.PI*2/(8+i%4)+t*(i%2?1:-1);const r=50+Math.max(0,t-.65)*240;c.beginPath();if(i%3===0){c.moveTo(640,340);c.lineTo(640+Math.cos(a)*r,340+Math.sin(a)*r);}else c.arc(640+Math.cos(a)*r*.35,340+Math.sin(a)*r*.35,r*.6,a,a+1.7);c.stroke();}c.restore();}};
Roster.add(d);
});
})();
