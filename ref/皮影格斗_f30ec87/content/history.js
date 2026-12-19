// 史实身份与戏台演绎分栏记录；造型、武器特效和招式不是史实复原。
(function(){
const rows=[
['zhaoyun','赵云','枪','常山突阵','长坂护主','蜀汉将领，字子龙。','长坂之战中保护刘禅与甘夫人脱险。','三国志·卷三十六','36'],
['lvbu','吕布','戟','飞将横戟','辕门定戟','东汉末年将领，字奉先。','本传记载其善骑射及辕门射戟之事。','三国志·卷七','07'],
['zhugeliang','诸葛亮','扇','羽扇调阵','八阵出师','蜀汉丞相，字孔明。','本传记载其推演兵法、作八阵图。','三国志·卷三十五','35'],
['liubei','刘备','双刃','双锋进阵','汉昭烈阵','蜀汉开国皇帝，字玄德。','先主传记载其在蜀地建立政权、即皇帝位。','三国志·卷三十二','32'],
['zhangfei','张飞','枪','燕人断喝','长坂拒敌','蜀汉将领，字益德。','长坂之战据水断桥、拒退追兵。','三国志·卷三十六','36'],
['libai','李白','剑','长风破浪','诗卷长歌','唐代诗人，字太白。','旧唐书记载其诗才、游历与待诏翰林经历。','旧唐书·卷一百九十下','tang'],
['dianwei','典韦','双刃','双戟开阵','宛城死战','东汉末年曹操部将。','本传记载其持双戟作战及宛城护卫曹操。','三国志·卷十八','18'],
['taishici','太史慈','鞭','信义突围','神亭交锋','东汉末年将领，字子义。','本传记载其与孙策在神亭交战，后归附孙策。','三国志·卷四十九','49'],
['huangzhong','黄忠','弓','挽弓进击','定军山鼓','蜀汉将领，字汉升。','定军山之战率兵击败并斩杀夏侯渊。','三国志·卷三十六','36'],
['hanxin','韩信','剑','分兵破阵','背水决胜','秦汉之际军事人物，淮阴人。','淮阴侯列传记载其井陉背水列阵取胜。','史记·卷九十二','han']
];
const details={zhaoyun:'银甲长枪取戏曲武生形象，兵器造型为游戏设计。',lvbu:'方天戟、双翎冠取演义和戏曲形象。',zhugeliang:'羽扇纶巾取传统文艺形象，阵势特效为游戏创作。',liubei:'双股剑取演义形象，双剑招式为游戏创作。',zhangfei:'丈八蛇矛、黑脸取演义和戏曲形象。',libai:'持剑格斗、诗卷剑气为游戏创作，不代表其真实战绩。',dianwei:'本传记有双戟；具体刃形与连招为游戏设计。',taishici:'双鞭为本作戏台演绎；本传另记手戟、弓术。',huangzhong:'弓手形象取传统文艺演绎，不把箭雨特效当作史实。',hanxin:'持剑形象参考列传；军阵和招式为游戏演绎。'};
for(const [id,name,weapon,skill,ult,bio,event,book,vol] of rows){const d=Roster.get(id);d.name=name;d.skillName=skill;d.ultName=ult;d.ult.bigText=ult;d.historical=true;d.history={bio,event,book,interpretation:details[id],url:vol==='tang'?'https://zh.wikisource.org/wiki/舊唐書/卷190下':vol==='han'?'https://zh.wikisource.org/wiki/史記/卷092':'https://zh.wikisource.org/wiki/三國志/卷'+vol};d.info={身份:bio,典故:event,出处:'《'+book+'》',武器:details[id],特点:'皮影戏格斗演绎',技能:skill+'（游戏招式）',大招:ult+'（游戏演出）'};ShadowArt.profiles[id][0]=weapon;d._portrait=null;d._poses={};}
Roster.get('guanyu').historical=true;Roster.get('goujian').historical=true;
const ink=[30,25,21,.94],skin=[224,189,140,.9],gold=[217,177,95,.9],white=[237,230,203,.9];
for(let i=0;i<rows.length;i++){const d=Roster.get(rows[i][0]),id=d.id,helm=['zhaoyun','lvbu','zhangfei','dianwei','taishici','huangzhong'].includes(id),beard=['zhugeliang','liubei','zhangfei','huangzhong','hanxin'].includes(id);const col=id==='zhaoyun'?white:id==='libai'?white:ShadowArt.profiles[id][1];const rgb=Array.isArray(col)?col:[parseInt(col.slice(1,3),16),parseInt(col.slice(3,5),16),parseInt(col.slice(5),16),.9];
d.parts['头']={box:[-65,-125,120,190],scale:1.12,draw(p){p.shape([[-17,0],[8,3],[17,-9],[16,-17],[23,-21],[18,-28],[27,-32],[17,-41],[13,-54],[-5,-61],[-20,-49],[-22,-26]],id==='zhangfei'?[58,44,35,.95]:skin);p.shape([[-20,-26],[-24,-57],[-10,-69],[9,-66],[18,-52],[14,-47],[0,-55],[-13,-42]],ink);p.line([[3,-43],[12,-46],[20,-42]],id==='zhangfei'?4:2.6,{color:ink});p.line([[6,-36],[18,-37]],2,{color:p.HOLE});p.line([[9,-16],[18,-18]],1.3,{color:ink});
if(helm){p.shape([[-25,-44],[-27,-67],[-11,-86],[12,-81],[22,-63],[21,-45],[12,-56],[-11,-58]],rgb);p.band([[-23,-56],[18,-56]],3,gold);p.ellipse(-20,-51,8,11,gold);p.dots([[-20,-51],[0,-72]],2);if(id==='lvbu'){for(let s of [-1,1]){p.line([[-4+s*9,-75],[-15+s*45,-112],[-45+s*28,-117],[-55+s*8,-90]],4,{color:[173,55,35,.9],smooth:true});}}else p.band([[0,-82],[-20,-105],[-48,-98]],4,id==='zhaoyun'?white:[170,48,28,.9],true);}
else if(id==='libai'){p.shape([[-24,-53],[-20,-77],[5,-84],[18,-66],[16,-52]],ink);p.band([[-20,-58],[-43,-44],[-52,-19]],4,white,true);}
else {p.shape([[-24,-52],[-20,-80],[7,-89],[20,-66],[17,-51]],rgb);if(id==='liubei')p.band([[-17,-75],[13,-75]],4,gold);if(id==='zhugeliang')p.line([[-14,-71],[14,-72]],3,{color:ink});}
if(beard){const b=id==='huangzhong'?white:ink;p.shape([[0,-6],[17,-10],[18,17],[9,id==='zhugeliang'?55:38],[-4,27],[-8,5]],b);p.holeLine([[6,2],[8,29]],1,true);}p.ellipse(-12,-28,3,5,null,{line:1});}};
}
// 与历史人物身份相配的兵器；以下具体造型均为戏台设计。
function twin(p,halberd){for(const side of [-1,1]){const x=side*19;p.shape([[x-4,-25],[x+4,-25],[x+4,25],[x-4,25]],ink);p.band([[x-15,24],[x+15,24]],3,gold);p.shape([[x-7,28],[x-6,127],[x,166],[x+6,127],[x+7,28]],white,{sharp:true});p.line([[x,34],[x,150]],1,{color:gold});if(halberd)p.shape([[x+5,75],[x+29,57],[x+33,90],[x+18,114],[x+7,102]],white,{sharp:true});}}
Roster.get('liubei').parts['武器']={box:[-55,-30,110,210],draw(p){twin(p,false);}};
Roster.get('dianwei').parts['武器']={box:[-55,-30,110,210],draw(p){twin(p,true);}};
Roster.get('zhangfei').parts['武器']={box:[-25,-90,50,330],draw(p){p.band([[0,-80],[0,151]],7,ink);p.line([[0,145],[-11,164],[12,183],[-5,204],[0,231]],10,{color:white,smooth:true});p.band([[-6,146],[7,146]],4,gold);}};
Roster.get('zhugeliang').parts['武器']={box:[-75,-10,150,155],draw(p){p.band([[0,-8],[0,62]],6,ink);for(let k=0;k<9;k++){const a=-1+k*.24;p.shape([[0,55],[Math.sin(a)*75,57+Math.cos(a)*55],[Math.sin(a+.1)*77,60+Math.cos(a+.1)*63]],white);p.line([[0,55],[Math.sin(a)*70,57+Math.cos(a)*52]],1,{color:gold});}}};
Roster.get('taishici').parts['武器']={box:[-50,-30,100,210],draw(p){for(let s of [-1,1]){const x=s*19;p.band([[x,-25],[x,148]],7,ink);for(let y=25;y<151;y+=12)p.band([[x-5,y],[x+5,y]],3,gold);p.shape([[x-6,150],[x,173],[x+6,150]],white);}}};
Roster.get('huangzhong').parts['武器']={box:[-45,-20,110,220],draw(p){p.line([[0,-15],[39,25],[48,78],[35,136],[0,184]],7,{color:gold,smooth:true});p.line([[0,-15],[0,184]],1.2,{color:white});p.band([[38,64],[43,94]],8,ink);p.line([[-32,78],[79,78]],3,{color:ink});p.shape([[75,72],[89,78],[75,84]],white,{sharp:true});}};
Roster.get('hanxin').parts['武器']=Roster.get('libai').parts['武器'];
for(const row of rows){const d=Roster.get(row[0]);d._img={};d._portrait=null;}
// 点将页面呈现史实与演绎，离线也能看到史料标题。
const draw=SelectScreen.prototype.draw;SelectScreen.prototype.draw=function(c){draw.call(this,c);const d=Roster.list[this.cur[this.focus||0]];if(!d.history)return;c.save();c.fillStyle='rgba(238,219,174,.96)';c.fillRect(415,542,448,116);U.text(c,d.name+' · '+d.history.bio,430,558,16,'#5c2b18',{align:'left',bold:true});let y=581;c.font=U.font(14);for(const line of U.wrap(c,d.history.event,418)){U.text(c,line,430,y,14,'#533b25',{align:'left'});y+=18;}U.text(c,'史料：《'+d.history.book+'》',430,628,13,'#795434',{align:'left'});U.text(c,'兵器与招式为传统文艺 / 游戏演绎',430,648,12,'#795434',{align:'left'});c.restore();};
})();
