// 黄忠箭矢演出；舞台景片由 ShadowScenery 统一绘制。
(function(){const draw=UltScene.prototype.draw;
function arrow(c,x,y,angle,len,alpha){c.save();c.globalAlpha=alpha;c.translate(x,y);c.rotate(angle);c.strokeStyle='#f6df9c';c.lineWidth=2;c.beginPath();c.moveTo(-len,0);c.lineTo(0,0);c.stroke();c.fillStyle='#fff0c9';c.beginPath();c.moveTo(9,0);c.lineTo(-6,-4);c.lineTo(-2,0);c.lineTo(-6,4);c.closePath();c.fill();c.restore();}
UltScene.prototype.draw=function(c){draw.call(this,c);if(this.video)return;const t=this.t/CONFIG.fps,dir=this.caster.x<=this.target.x?1:-1,id=this.caster.def.id;c.save();
if(id==='huangzhong'){for(const start of [1.12,2.0,2.82,3.98]){const dt=t-start;if(dt<0||dt>.65)continue;const n=start>3?21:3;for(let i=0;i<n;i++){const k=Math.max(0,Math.min(1,(dt-i*.009)/.48)),origin=ShadowChoreo.tip(this,start,dir),x=origin[0]+dir*k*650,y=origin[1]+i%7*8-Math.sin(k*Math.PI)*(25+i%4*10);arrow(c,x,y,dir>0?.15:Math.PI-.15,60+18*k,1-k*.5);}}}
c.restore();};})();
