// 黄忠专属弓手姿态与招式数据，弓面朝前、弦在身侧；左右由骨架镜像处理。
(function(){const d=Roster.get('huangzhong');d.ranged=true;d.stats.reach=960;d.stats.walkSpeed=240;
const pose=(body,back1,back2)=>({body,head:-3,armF1:78,armF2:6,weapon:body-84,armB1:back1,armB2:back2,legF1:23,legF2:-20,legB1:-20,legB2:-10});
d.poses.idle=pose(2,60,-55);d.poses.bow_draw=pose(-4,51,-68);d.poses.bow_release=pose(4,72,-20);d.poses.guard=pose(-6,58,-42);d.poses.win=pose(0,55,-40);
for(const n of ['jump','fall','air_wind','air_hit','skill_wind','skill_hit','ult_hold'])d.poses[n]=pose(n.includes('wind')?-4:2,54,-60);
d._poses={};d._portrait=null;d.skillName='蓄势穿云';d.info.技能='蓄势穿云（游戏招式）：蓄力射出重箭。';
const shot=(damage,next,startup=.28)=>({next:next||null,segs:[{phase:'startup',t:startup,pose:'bow_draw'},{phase:'active',t:.08,pose:'bow_release',hit:{damage,projectile:true,speed:850,push:180,stun:.3,shake:1}},{phase:'recovery',t:.32,pose:'idle'}]});
d.moves.atk1=shot(6,'atk2');d.moves.atk2=shot(6,'atk3',.23);d.moves.atk3=shot(8,null,.3);d.moves.skill=shot(14,null,.6);d.moves.skill.cooldown=5;d.moves.skill.segs[1].hit.speed=1060;d.moves.skill.segs[1].hit.push=300;d.moves.air=shot(6,null,.22);d.moves.air.air=true;
d.parts['武器']={box:[-50,-95,145,190],draw(p){const gold=[203,156,72,.95],dark=[61,39,25,.95],light=[245,225,171,.9];p.line([[-18,-83],[10,-64],[28,-34],[34,0],[28,34],[10,64],[-18,83]],7,{color:gold,smooth:true});p.line([[-18,-83],[-39,0],[-18,83]],1.2,{color:light});p.band([[30,-10],[34,11]],8,dark);for(const y of [-58,-40,40,58])p.line([[y<0?12:11,y],[20,y+4]],1.2,{color:dark});p.line([[-39,0],[80,0]],2.4,{color:dark});p.shape([[89,0],[75,-4],[78,0],[75,4]],light,{sharp:true});p.line([[-34,-4],[-26,0],[-34,4]],1.4,{color:light});}};
const animate=Fighter.prototype.animate;Fighter.prototype.animate=function(){animate.call(this);if(this.def.ranged){this.puppet.cur.weapon=this.puppet.cur.body-this.puppet.cur.armF1-this.puppet.cur.armF2;}};
})();
