// 原创影客造型：每人独立脸谱、头饰、衣甲剪影和武器部件。
(function(){
const designs=[
['zhaoyun',0,44,92,'#ab382b','#e2b257'],['lvbu',1,61,104,'#235c75','#9abcb6'],['zhugeliang',2,39,101,'#905778','#e6c6a3'],['liubei',3,50,95,'#b77b22','#f5cd68'],['zhangfei',4,72,90,'#51554a','#bd9e68'],['libai',5,36,104,'#539b9d','#d6e9d7'],['dianwei',6,42,87,'#584f83','#b8a9d7'],['taishici',7,38,105,'#527b43','#c4c47f'],['huangzhong',8,65,104,'#8d3626','#dd9a55'],['hanxin',9,42,112,'#b8a17b','#f3dfb1']];
const rgba=(hex,a=.88)=>[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5),16),a];
const black=[33,23,20,.95],skin=[220,181,131,.88],white=[247,231,191,.9];
for(const [id,n,w,h,color,trim] of designs){const d=Roster.get(id),C=rgba(color),G=rgba(trim),heavy=[1,4,8].includes(n),slim=[2,5,7,9].includes(n);d.palette=Object.assign({},d.palette,{robe:C});d.alt={robe:[[44,74,112,.9],[145,57,37,.9],[42,94,75,.9],[43,75,114,.9],[123,66,46,.9],[104,67,115,.9],[139,64,42,.9],[55,68,112,.9],[46,92,69,.9],[56,81,119,.9]][n]};delete d._swap;d.size.bodyLen=h;d.size.shoulder=[2,h-10];d.size.neck=[4,0];d.size.upperArm=heavy?44:37;d.size.thigh=heavy?48:54;
d.parts['身']={box:[-w/2-5,-h-5,w+10,h+60],draw(p){const hem=slim?w*.7:w*.62;
p.shape([[-w*.32,-h],[w*.34,-h],[w*.5,-h+24],[w*.36,-35],[hem,46],[0,54],[-hem,42],[-w*.36,-32],[-w*.5,-h+24]],C);
p.band([[-w*.3,-h+7],[0,-h+25],[w*.28,-h+6]],3,G,true);p.band([[-w*.36,-31],[w*.36,-31]],8,G);
if(heavy){p.shape([[-w*.35,-h+19],[w*.35,-h+19],[w*.3,-40],[-w*.3,-40]],G);for(let y=-h+25;y<-43;y+=9)for(let x=-w*.25;x<w*.28;x+=10)p.line([[x-4,y],[x,y+5],[x+4,y]],1.2,{color:C});p.ellipse(0,-h+43,12,12,C);p.dots([[0,-h+43]],3);}
else {p.band([[w*.2,-h+15],[-w*.28,-38],[w*.25,37]],7,G,true);for(let y=-h+30;y<25;y+=18){p.ellipse(-w*.17,y,5,3,null,{line:1.1});p.holeLine([[-w*.17-6,y],[w*.2,y+9]],1,true);}}
for(let k=-1;k<=1;k++){p.holeLine([[k*w*.22,-18],[k*hem*.65,40]],1.6,true);p.dots([[k*hem*.65,33]],2);}p.band([[-hem+4,39],[0,48],[hem-4,42]],3,G,true);
if(n===2||n===9)p.shape([[-w*.4,-h+10],[-w*.8,-h+40],[-w*.65,30],[-w*.35,50],[-w*.4,-30]],rgba(color,.5));}};
d.parts['头']={box:[-48,-105,100,150],scale:1.12,draw(p){
// 面部轮廓包含眉骨、鼻尖、唇与下颌，不再借用原有人物的脸。
p.shape([[-15,2],[8,4],[15,-7],[15,-14],[21,-18],[17,-23],[27,-29],[18,-35],[17,-48],[6,-59],[-11,-55],[-21,-38],[-18,-15]],n===4?rgba('#9c663f'):n===8?rgba('#a9402e'):skin);
p.shape([[-20,-30],[-22,-51],[-12,-65],[9,-65],[19,-51],[16,-44],[2,-53],[-8,-42],[-10,-17]],black);
p.line([[4,-40],[12,-44],[19,-41]],2.5,{color:black});p.line([[6,-35],[17,-36]],2.3,{color:p.HOLE});p.line([[16,-15],[9,-14]],1.5,{color:black});p.ellipse(-10,-26,3,5,null,{line:1.3});
if(n===0){p.shape([[-22,-50],[-18,-78],[0,-88],[19,-71],[18,-48]],C);for(let k=0;k<3;k++)p.band([[-9+k*8,-73],[-42-k*8,-101],[-60-k*8,-72]],4,k%2?G:C,true);}
if(n===1){p.shape([[-25,-46],[-27,-73],[-7,-90],[19,-76],[22,-43]],G);p.shape([[-13,-70],[0,-98],[15,-70]],C);p.band([[-22,-63],[-39,-95],[-46,-91]],5,G,true);p.band([[17,-63],[33,-96],[42,-91]],5,G,true);}
if(n===2){p.shape([[-18,-53],[-14,-70],[4,-76],[17,-59]],C);p.ellipse(-12,-72,9,9,G);p.ellipse(-12,-72,4,4,C);p.band([[-21,-43],[-42,-15],[-38,25]],6,C,true);p.dots([[-21,-65],[-27,-57],[-30,-49]],2);}
if(n===3){p.ellipse(0,-62,30,29,C);for(let k=0;k<9;k++){const a=-Math.PI+k*Math.PI/8;p.shape([[Math.cos(a)*23,-62+Math.sin(a)*23],[Math.cos(a)*40,-62+Math.sin(a)*40],[Math.cos(a+.14)*24,-62+Math.sin(a+.14)*24]],G,{sharp:true});}p.shape([[-16,-48],[0,-58],[19,-46],[13,-24],[0,-17],[-15,-25]],G);p.line([[-8,-35],[11,-35]],3,{color:black});}
if(n===4){p.shape([[-23,-47],[-23,-65],[0,-74],[23,-62],[23,-45]],C);p.band([[-23,-48],[22,-48]],5,G);p.shape([[-13,-7],[12,-8],[18,22],[1,39],[-19,19]],black);p.holeLine([[-8,0],[-4,27]],1,true);}
if(n===5){p.shape([[-20,-48],[-25,-68],[-7,-85],[5,-65],[22,-68],[17,-47]],white);p.ellipse(-17,-62,8,11,C);p.band([[-18,-39],[-38,0],[-32,40]],4,white,true);}
if(n===6){p.shape([[-23,-47],[-16,-73],[1,-87],[21,-65],[20,-42]],C);p.shape([[-18,-33],[17,-33],[16,-13],[-13,-10]],black);p.line([[-15,-24],[14,-25]],1,{color:G});p.band([[-20,-49],[-50,-40],[-62,-17]],4,C,true);}
if(n===7){p.shape([[-20,-50],[-26,-76],[-12,-88],[2,-69],[16,-79],[22,-49]],C);p.ellipse(-14,-70,7,10,G);p.shape([[-19,-28],[-32,-9],[-28,14],[-15,28],[-12,13],[-23,2],[-19,-12]],black);}
if(n===8){p.shape([[-23,-45],[-24,-71],[-4,-87],[22,-69],[23,-43]],C);p.shape([[-21,-65],[-43,-88],[-39,-56],[-18,-45]],G);p.shape([[16,-67],[35,-91],[38,-60],[22,-46]],G);p.line([[4,-41],[17,-34]],4,{color:black});p.shape([[-10,-4],[13,-7],[8,25],[-9,19]],black);}
if(n===9){p.shape([[-18,-49],[-17,-72],[0,-89],[18,-69],[16,-47]],white);for(let side of [-1,1]){p.line([[side*10,-70],[side*23,-96],[side*35,-102]],4,{color:G});p.line([[side*23,-96],[side*18,-108]],3,{color:G});}p.band([[-18,-42],[-28,-12],[-22,18]],4,G,true);}
p.dots([[0,-62]],2);}};
for(const key of ['上臂','下臂'])d.parts[key]={box:[-22,-8,44,74],draw(p){const wide=slim?20:heavy?17:13;p.shape([[-11,-5],[11,-5],[wide,42],[wide-5,61],[-wide,57],[-12,25]],C);p.band([[-wide,49],[wide,48]],3,G);for(let k=0;k<3;k++)p.dots([[-6+k*6,35+k%2*5]],1.6);if(heavy)p.shape([[-15,-5],[0,-13],[16,-4],[14,13],[-14,12]],G);}};
const W=ShadowArt.profiles[id][0];d.parts['武器']={box:[-95,-110,190,340],draw(p){
const metal=[228,230,201,.82],dark=[71,51,35,.95];const shaft=(end=135)=>{p.shape([[-3,-70],[3,-70],[3,end],[-3,end]],dark,{sharp:true});for(let y=-50;y<end;y+=19)p.band([[-3,y],[3,y+3]],1.6,G);};
if(W==='枪'){shaft(153);p.shape([[-7,138],[-14,171],[0,220],[14,171],[7,138]],metal,{sharp:true});p.line([[0,146],[0,209]],1.5,{color:G});for(let k=0;k<5;k++)p.band([[0,142],[-24-k*5,120-k*8],[-29-k*4,95]],3,C,true);}
else if(W==='戟'){shaft(150);p.shape([[-6,135],[-11,178],[0,214],[11,178],[6,135]],metal,{sharp:true});for(let side of [-1,1])p.shape([[side*4,138],[side*31,128],[side*42,155],[side*37,183],[side*24,167],[side*18,149],[side*4,150]],metal,{sharp:true});p.ellipse(0,141,6,8,G);}
else if(W==='剑'){p.shape([[-5,-30],[5,-30],[4,25],[-4,25]],dark);p.shape([[-24,22],[24,22],[18,30],[-18,30]],G,{sharp:true});p.shape([[-8,30],[-7,139],[0,183],[7,139],[8,30]],metal,{sharp:true});p.line([[0,32],[0,171]],1.3,{color:G});p.band([[0,-30],[-20,-51],[-15,-74]],3,C,true);}
else if(W==='双刃'){for(let side of [-1,1]){const x=side*16;p.shape([[x-3,-20],[x+3,-20],[x+3,31],[x-3,31]],dark);p.shape([[x-4,25],[x+side*25,45],[x+side*19,95],[x,140],[x-side*5,87]],metal,{sharp:true});p.band([[x-13,26],[x+13,26]],3,G);} }
else if(W==='扇'){p.ellipse(0,4,4,6,G);for(let k=0;k<10;k++){const a=-.2+k*.25,b=a+.25,r=112;p.shape([[0,4],[Math.cos(a)*r,4+Math.sin(a)*r],[Math.cos(b)*r,4+Math.sin(b)*r]],k%2?C:G,{sharp:true});p.line([[0,4],[Math.cos(a)*r,4+Math.sin(a)*r]],1.4,{color:dark});p.dots([[Math.cos(a+.1)*88,4+Math.sin(a+.1)*88]],2);}}
else if(W==='轮'){p.ellipse(0,55,67,67,G);p.ellipse(0,55,49,49,rgba('#382a1b',.7));for(let k=0;k<12;k++){const a=k*Math.PI/6;p.shape([[Math.cos(a)*60,55+Math.sin(a)*60],[Math.cos(a+.2)*85,55+Math.sin(a+.2)*85],[Math.cos(a+.3)*61,55+Math.sin(a+.3)*61]],metal,{sharp:true});}p.band([[-48,55],[48,55]],5,dark);}
else if(W==='锤'){shaft(120);p.shape([[-61,101],[-47,86],[47,86],[62,102],[62,150],[47,164],[-47,164],[-61,149]],G,{sharp:true});p.shape([[-38,94],[38,94],[38,156],[-38,156]],C,{sharp:true});for(let k=-1;k<=1;k++)p.band([[k*23,97],[k*23,154]],3,G);p.ellipse(0,124,13,16,G);p.ellipse(0,124,6,8,C);}
else if(W==='鞭'){p.band([[0,-25],[0,24]],8,dark);const pts=[];for(let k=0;k<24;k++)pts.push([Math.sin(k*.35)*35,k*7+24]);p.line(pts,6,{color:C,smooth:true});for(let k=0;k<24;k+=2)p.ellipse(pts[k][0],pts[k][1],4,4,G);p.shape([[pts[23][0]-8,184],[pts[23][0],211],[pts[23][0]+8,184]],metal);}
else if(W==='斧'){shaft(170);p.shape([[-4,112],[-43,87],[-78,101],[-82,154],[-48,180],[-21,151],[0,145],[21,151],[48,180],[82,154],[78,101],[43,87],[4,112]],metal,{sharp:true});p.shape([[-24,116],[0,103],[24,116],[19,143],[-19,143]],C);p.ellipse(0,127,8,9,G);}
else {shaft(156);p.ellipse(0,150,29,38,G);p.ellipse(0,150,20,28,C);p.line([[-16,130],[-35,104],[-29,89]],4,{color:G});p.line([[16,130],[35,104],[29,89]],4,{color:G});for(let k=-1;k<=1;k++){p.band([[k*15,174],[k*19,207]],2,G,true);p.ellipse(k*19,209,4,6,white);}}
}};d._img={};d._portrait=null;d._poses={};}
// 两位原有人物保留标志性脸谱和武器，增加衣甲雕花与刃面纹样。
for(const id of ['guanyu','goujian']){const d=Roster.get(id),base=d.parts['身'].draw;d.parts['身'].draw=function(p){base(p);for(let y=-76;y<-35;y+=13){p.ellipse(-9,y,5,3,null,{line:1});p.ellipse(9,y,5,3,null,{line:1});}p.holeLine([[-18,8],[-9,22],[0,10],[9,25],[18,9]],1.3,true);};}
})();
