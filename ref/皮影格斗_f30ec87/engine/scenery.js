// 奥义景片：三套缓存绘景，留白作为演员的亮幕，景物退到画面两侧。
const ShadowScenery=(()=>{
const cache=new Map();const painting=new Image();painting.onload=()=>cache.clear();painting.src='assets/parts/scenery/silk-landscape-v1.png';/* 合并时挪的：网站只给 assets/parts 和 assets/ult 里的图片，原来的 assets/scenes 在网上取不到 */const schemes={river:{sky:'#b8c9c1',light:'#f0e3bf',far:'#8da5a0',mid:'#64877e',near:'#344d48',water:'#a5bab0'},mountain:{sky:'#c9b58e',light:'#f1dfb7',far:'#b9a98b',mid:'#8d876e',near:'#4a5145',water:'#baae90'},scholar:{sky:'#b5c3bd',light:'#eee5ce',far:'#a7b7ad',mid:'#788e81',near:'#3d5549',water:'#c3cfc2'}};
const kind=id=>['libai','zhugeliang','liubei'].includes(id)?'scholar':['huangzhong','zhangfei','lvbu','dianwei'].includes(id)?'mountain':'river';
function rand(seed){let x=seed;return()=>{x=(Math.imul(x,1664525)+1013904223)|0;return (x>>>0)/4294967296;};}
function mountain(c,x,y,s,color,alpha){c.save();c.translate(x,y);c.scale(s,s);c.globalAlpha=alpha;c.fillStyle=color;c.beginPath();c.moveTo(-160,390);c.bezierCurveTo(-70,340,-50,210,18,205);c.bezierCurveTo(44,167,57,90,87,114);c.bezierCurveTo(105,75,115,-35,149,0);c.bezierCurveTo(168,-21,187,76,208,111);c.bezierCurveTo(255,145,234,230,285,261);c.bezierCurveTo(316,211,326,181,343,217);c.bezierCurveTo(374,260,388,342,510,390);c.closePath();c.fill();
const r=rand(Math.round(x+y+s*100));c.strokeStyle=color;c.lineCap='round';for(let i=0;i<65;i++){const xx=25+r()*270,yy=145+r()*190;c.globalAlpha=alpha*(.12+r()*.16);c.lineWidth=.5+r()*2;c.beginPath();c.moveTo(xx,yy);c.bezierCurveTo(xx-8,yy+18,xx+13,yy+29,xx-6,yy+50+r()*40);c.stroke();}c.restore();}
function pine(c,x,y,s,color){c.save();c.translate(x,y);c.scale(s,s);c.strokeStyle=color;c.fillStyle=color;c.lineCap='round';c.lineWidth=7;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-10,-65,22,-140,6,-220);c.stroke();const r=rand(88);for(let i=0;i<13;i++){const yy=-35-i*13,side=i%2?1:-1,l=(1-i/18)*(42+r()*20);c.lineWidth=3-i*.12;c.beginPath();c.moveTo(7,yy+12);c.quadraticCurveTo(side*l*.55,yy+3,side*l,yy-5);c.stroke();for(let j=0;j<17;j++){const k=j/17,xx=7+side*l*k,yyy=yy+8-k*13;c.lineWidth=.7+r()*.5;c.beginPath();c.moveTo(xx,yyy);c.lineTo(xx+side*(5+r()*12),yyy-7-r()*10);c.stroke();}}c.restore();}
function pavilion(c,x,y,s,color){c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=color;c.strokeStyle=color;c.lineWidth=3;for(const xx of [-32,32])c.fillRect(xx,-53,4,60);c.fillRect(-40,3,84,5);c.beginPath();c.moveTo(-64,-48);c.bezierCurveTo(-40,-46,-15,-65,0,-78);c.bezierCurveTo(25,-57,40,-46,63,-48);c.quadraticCurveTo(25,-29,-64,-48);c.fill();c.lineWidth=1;for(let i=-3;i<=3;i++){c.beginPath();c.moveTo(i*12,-49);c.lineTo(i*9,-64+Math.abs(i)*5);c.stroke();}c.fillRect(-29,-15,60,2);c.restore();}
function create(type){const cv=document.createElement('canvas');cv.width=1280;cv.height=720;const c=cv.getContext('2d'),p=schemes[type],r=rand(type==='river'?712:type==='mountain'?138:505);
if(painting.complete&&painting.naturalWidth){c.filter=type==='mountain'?'sepia(.13) saturate(.88)':type==='scholar'?'saturate(.65) brightness(1.035)':'none';c.drawImage(painting,0,0,1280,620);c.drawImage(painting,0,painting.naturalHeight*.845,painting.naturalWidth,painting.naturalHeight*.155,0,525,1280,195);c.filter='none';return cv;}
const sky=c.createLinearGradient(0,45,0,650);sky.addColorStop(0,p.sky);sky.addColorStop(.48,p.light);sky.addColorStop(1,p.water);c.fillStyle=sky;c.fillRect(0,0,1280,720);
// 远、中、近景片有各自的色阶与高度，云气隔开山体。
mountain(c,-70,170,.72,p.far,.3);mountain(c,770,190,.75,p.far,.23);mountain(c,980,180,.85,p.far,.22);
mountain(c,-155,175,1.08,p.mid,.43);mountain(c,1040,100,1.12,p.mid,.34);
const fog=c.createLinearGradient(0,310,0,590);fog.addColorStop(0,'rgba(240,232,204,0)');fog.addColorStop(.55,'rgba(240,232,204,.62)');fog.addColorStop(1,'rgba(240,232,204,0)');c.fillStyle=fog;c.fillRect(0,310,1280,280);
if(type==='river'){for(let i=0;i<38;i++){const y=458+i*4.2,x=r()*1230,len=15+r()*125;c.strokeStyle=i%3?'rgba(80,117,111,.17)':'rgba(240,236,209,.4)';c.lineWidth=.5+r();c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+len*.25,y-1,x+len*.65,y+2,x+len,y);c.stroke();}}
if(type==='scholar'){pavilion(c,176,458,.85,p.mid);c.strokeStyle='rgba(100,126,110,.4)';c.lineWidth=2;c.beginPath();c.moveTo(65,475);c.quadraticCurveTo(215,445,320,479);c.stroke();}
// 近景山石仅占两侧，绝不把主角埋进高对比背景。
c.fillStyle=p.near;c.globalAlpha=.65;c.beginPath();c.moveTo(0,580);c.bezierCurveTo(75,550,112,585,170,604);c.bezierCurveTo(95,624,70,654,0,681);c.closePath();c.fill();c.globalAlpha=.5;c.beginPath();c.moveTo(1280,575);c.bezierCurveTo(1215,579,1204,619,1125,641);c.lineTo(1280,700);c.closePath();c.fill();c.globalAlpha=.75;pine(c,42,599,.86,p.near);c.globalAlpha=.5;pine(c,1263,598,.63,p.near);c.globalAlpha=1;
// 纸本颗粒在初始化时缓存；帧循环不生成纹理。
const im=c.getImageData(0,0,1280,720);for(let i=0;i<im.data.length;i+=4){const n=(r()-.5)*9;im.data[i]+=n;im.data[i+1]+=n;im.data[i+2]+=n;}c.putImageData(im,0,0);
// 幕布的微细纵横纤维，避免以前整齐醒目的粗线。
c.lineWidth=.35;for(let y=0;y<720;y+=3){c.strokeStyle='rgba(72,51,27,.026)';c.beginPath();c.moveTo(0,y);c.lineTo(1280,y+.5);c.stroke();}for(let x=0;x<1280;x+=5){c.strokeStyle='rgba(255,245,218,.028)';c.beginPath();c.moveTo(x,0);c.lineTo(x+.3,720);c.stroke();}
return cv;}
function draw(c,id,t,pulse){const type=kind(id);if(!cache.has(type))cache.set(type,create(type));c.drawImage(cache.get(type),0,0);
// 侧幕是实体绸缎与木框；金线压边，不做悬浮 UI 卡片。
for(const right of [false,true]){c.save();if(right){c.translate(1280,0);c.scale(-1,1);}const g=c.createLinearGradient(0,0,72,0);g.addColorStop(0,'#281914');g.addColorStop(.5,'#642c21');g.addColorStop(1,'#391e17');c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(90,0);c.bezierCurveTo(62,110,95,190,40,282);c.bezierCurveTo(34,380,20,510,38,720);c.lineTo(0,720);c.closePath();c.fill();c.strokeStyle='#a7834c';c.lineWidth=1.2;c.beginPath();c.moveTo(83,0);c.bezierCurveTo(55,110,88,190,33,282);c.bezierCurveTo(27,380,13,510,31,720);c.stroke();c.restore();}
// 像背灯扫过绢面的暖光，幅度很小，亮度集中在演员周围。
const g=c.createRadialGradient(650+Math.sin(t*.6)*45,400,80,650,400,600);g.addColorStop(0,'rgba(255,240,191,'+(.1+pulse*.06)+')');g.addColorStop(1,'rgba(30,19,12,.15)');c.fillStyle=g;c.fillRect(40,45,1200,630);
c.strokeStyle='rgba(177,141,81,.65)';c.lineWidth=1;c.strokeRect(20,52,1240,615);}
return {draw,kind,get ready(){return painting.complete&&painting.naturalWidth>0;}};
})();
