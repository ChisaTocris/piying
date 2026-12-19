// 单一时间轴；直接求值关节与根运动，不再回放同一个挥刀窗口。
(function(){
for(const d of Roster.list){d.ult.duration=['guanyu','zhangfei','huangzhong'].includes(d.id)?5.8:5.4;d.ult.textAt=4.6;}
const videoUpdate=UltScene.prototype.update,clamp=x=>Math.max(0,Math.min(1,x));
function clock(t){return t<4.06?t:t<4.2?4.06:t-.14;}
UltScene.prototype.update=function(){if(this.video)return videoUpdate.call(this);const before=this.t/CONFIG.fps;this.t++;const now=this.t/CONFIG.fps;this.motionT=clock(now);const s=ShadowChoreo.sample(this.caster.def,this.motionT);Object.assign(this.puppet.cur,s.pose);Object.assign(this.puppet.target,s.pose);this.puppet.motionTick=this.t;
for(const [at,kind] of [[.95,'whoosh'],[1.27,'drum'],[1.86,'whoosh'],[2.12,'drum'],[2.7,'whoosh'],[2.96,'drum'],[3.7,'whoosh'],[4.06,'gong']])if(before<at&&now>=at){const w=this.caster.def.sound&&this.caster.def.sound.weapon;if(kind==='whoosh')Sound.swing(w,true);else if(kind==='drum')Sound.hit(w,1.1);else{Sound.hit(w,1.5);Sound.drum(1.2);}}/* 合并时改：风声换成抡兵器的声音，打中的鼓换成兵器打中的声音，最后一下的锣去掉、留一声大鼓 */
return this.t>=U.ticks(this.ult.duration);};
UltScene.prototype.draw=function(c){if(this.video){this.drawVideo(c);return;}
const raw=this.t/CONFIG.fps,t=clock(raw),dir=this.caster.x<=this.target.x?1:-1,color=ShadowArt.profiles[this.caster.def.id][1],s=ShadowChoreo.place(this,t,dir),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const hits=[1.27,2.12,2.96,4.06];let pulse=0;for(const hit of hits)if(raw>=hit)pulse=Math.max(pulse,Math.max(0,1-(raw-hit)/(hit>4?.55:.18))*(hit>4?1:.28));
c.save();c.fillStyle='#160d08';c.fillRect(0,0,1280,720);
ShadowScenery.draw(c,this.caster.def.id,raw,pulse);
c.save();if(!reduced){const trauma=pulse*pulse;c.translate(Math.sin(raw*87)*trauma*27,Math.cos(raw*63)*trauma*17);const z=1+(raw>.9&&raw<4.6?.035:0)+trauma*.04;c.translate(640,360);c.scale(z,z);c.translate(-640,-360);}
// 真实历史姿势残影：每道影子都有不同的手臂、腿和兵器位置。
if(!this.ghosts)this.ghosts=Array.from({length:3},()=>Puppet.create(this.caster.def));
if(t>.95&&t<4.3)for(let j=2;j>=0;j--){const past=ShadowChoreo.place(this,Math.max(0,t-(j+1)*.055),dir);Object.assign(this.ghosts[j].cur,past.pose);Puppet.draw(c,this.ghosts[j],past.x,past.y,dir,{scale:1.18,alpha:(3-j)*.045,alt:this.caster.alt,mode:'source-over'});}
ShadowBrush.draw(c,this,t,dir);
if(!this.enemyPuppet)this.enemyPuppet=Puppet.create(this.target.def);
const last=hits.filter(h=>raw>=h).pop()||0,dt=last?raw-last:100,knock=last>4?95:25;Puppet.snap(this.enemyPuppet,dt<.35?'hurt':'guard');const enemyX=(dir>0?960:320)+dir*knock*(last?Math.min(1,dt*5):0),enemyY=570-(dt<.35?Math.sin(dt/.35*Math.PI)*(last>4?70:25):0);
Puppet.draw(c,this.enemyPuppet,enemyX,enemyY,-dir,{scale:1.08,alpha:t>4.6?.45:.75,flash:pulse*.45,alt:this.target.alt,mode:'source-over'});
Object.assign(this.puppet.cur,s.pose);
if(t<.68){
// 入场只有短暂近景，随后回到完整身体动作。
Puppet.draw(c,this.puppet,dir>0?360:920,795,dir,{scale:2.1,alt:this.caster.alt,mode:'source-over'});
c.fillStyle='rgba(29,15,8,.72)';c.fillRect(dir>0?670:30,180,570,250);U.text(c,this.caster.def.name,dir>0?950:310,250,72,color,{bold:true});U.text(c,this.caster.def.ultName,dir>0?950:310,345,38,'#f1ddb2',{bold:true});
}else Puppet.draw(c,this.puppet,s.x,s.y,dir,{scale:1.18,alt:this.caster.alt,mode:'source-over'});
if(raw>=4.06&&raw<4.2&&!reduced){c.fillStyle='rgba(255,235,190,.2)';c.fillRect(0,48,1280,624);}
// 收尾保留完整人物和运动余势，题字晚到，不盖住连续攻击。
if(t>4.65){const a=clamp((t-4.65)/.25);c.save();c.globalAlpha=a;c.fillStyle='rgba(36,19,10,.78)';c.beginPath();c.moveTo(270,80);c.bezierCurveTo(530,58,810,105,1050,74);c.lineTo(1010,172);c.bezierCurveTo(750,155,510,190,250,164);c.closePath();c.fill();U.text(c,this.caster.def.ultName,650,125,51,'#f6dfae',{bold:true});c.restore();}
c.restore();c.fillStyle='#160d08';c.fillRect(0,0,1280,45);c.fillRect(0,675,1280,45);U.text(c,'秘 戏 · '+this.caster.def.name,640,24,21,'#d6b784',{bold:true});c.restore();};
})();
