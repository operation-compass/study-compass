// 総合ホームの画像（ブランド色の図案）を作る。実行: BRAND_FONTS=フォントのフォルダ node scripts/make-portal-art.cjs（PNGとSVGを出力→webpに変換）
const {chromium}=require('playwright'),fs=require('fs');
// フォント（Bodoni Moda opsz11/28、Inter）を置いたフォルダを BRAND_FONTS で指定する
const B=(process.env.BRAND_FONTS||'.')+'/';
const f64=n=>fs.readFileSync(B+n).toString('base64');
const css=`@font-face{font-family:Bod;src:url(data:font/ttf;base64,${f64('bodoni-o28-500.ttf')})}
@font-face{font-family:BodS;src:url(data:font/ttf;base64,${f64('bodoni-o11-500.ttf')})}
@font-face{font-family:Int;font-weight:500;src:url(data:font/ttf;base64,${f64('inter-1.ttf')})}
@font-face{font-family:Int;font-weight:600;src:url(data:font/ttf;base64,${f64('inter-2.ttf')})}
*{margin:0;box-sizing:border-box}body{width:var(--w);height:var(--h);overflow:hidden}`;
const SUMI='#141414',KAMI='#F5F2EB',HAI='#6B6760',KEI='#D9D4CB',WHITE='#FFFDF8';
const SUB=['#B5412F','#1F3F73','#7A5AAE','#2A6A4F','#C8902E'];
const lab=(t,c,x,y,anchor='start',size=13,ls=4)=>`<text x="${x}" y="${y}" fill="${c}" font-family="Int" font-weight="600" font-size="${size}" letter-spacing="${ls}" text-anchor="${anchor}">${t}</text>`;
// hero: a point expanding into rings, five subject marks
function hero(){const W=1440,H=640,cx=1000,cy=330;let s='';
 for(let i=1;i<=9;i++){const r=i*i*7+18;s+=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${i%3?'#CFC9BE':'#A9A398'}" stroke-width="${i%3?1.2:1.6}"/>`;}
 const marks=[[3,-120],[5,-35],[6,40],[7,150],[8,-170]];
 marks.forEach(([i,deg],k)=>{const r=i*i*7+18,a=deg*Math.PI/180;s+=`<circle cx="${cx+r*Math.cos(a)}" cy="${cy+r*Math.sin(a)}" r="${9-k*0.4}" fill="${SUB[k]}"/>`;});
 s+=`<circle cx="${cx}" cy="${cy}" r="12" fill="${SUMI}"/>`;
 s+=`<line x1="${cx-640}" y1="${cy}" x2="${cx+640}" y2="${cy}" stroke="${KEI}" stroke-width="1"/>`;
 s+=`<rect x="${cx+22}" y="${cy-30}" width="190" height="60" fill="${WHITE}"/>`+lab('KNOWING',SUMI,cx+30,cy-8,'start',12,5)+lab('EXPANDS THE WORLD',HAI,cx+30,cy+18,'start',12,5);
 return [W,H,`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${WHITE}"/>${s}</svg>`];}
// tiles: index-card covers with a large Bodoni letter
function tile(letter,word,active,bands){const W=720,H=540;const bg=active?SUMI:KAMI,fg=active?KAMI:'#9C978E',sub=active?'#A9A398':HAI,rule=active?'#3A3835':KEI;let s=`<rect width="${W}" height="${H}" fill="${bg}"/>`;
 s+=`<rect x="36" y="36" width="${W-72}" height="${H-72}" fill="none" stroke="${rule}"/>`;
 s+=`<text x="${W/2}" y="380" fill="${fg}" font-family="Bod" font-size="270" text-anchor="middle">${letter}</text>`;
 s+=`<line x1="250" y1="420" x2="470" y2="420" stroke="${rule}"/>`;
 s+=lab(word,sub,W/2,456,'middle',14,6);
 if(bands){SUB.forEach((c,i)=>{s+=`<rect x="${W/2-110+i*44}" y="74" width="36" height="5" fill="${c}"/>`;});}
 else s+=`<rect x="${W/2-18}" y="74" width="36" height="5" fill="${sub}"/>`;
 return [W,H,`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${s}</svg>`];}
// select: a row of book spines
function select(){const W=1000,H=460;let s=`<rect width="${W}" height="${H}" fill="${KAMI}"/><line x1="0" y1="392" x2="${W}" y2="392" stroke="${SUMI}" stroke-width="2"/>`;
 const cols=[SUMI,HAI,SUB[0],KEI,SUMI,SUB[1],'#3A3835',SUB[2],HAI,KEI,SUB[3],SUMI,'#8C877E',SUB[4],SUMI,KEI,HAI];
 let x=110;let seed=7;const rnd=()=>{seed=(seed*9301+49297)%233280;return seed/233280};
 cols.forEach((c,i)=>{const w=26+Math.round(rnd()*26),h=200+Math.round(rnd()*110);const lean=i===11;
  const g=`<g${lean?` transform="rotate(14 ${x+w} 392)"`:''}><rect x="${x}" y="${392-h}" width="${w}" height="${h}" fill="${c}"/><rect x="${x+5}" y="${392-h+18}" width="${w-10}" height="1.5" fill="${c===KEI?HAI:'#FFFDF855'}"/><rect x="${x+5}" y="${392-h+24}" width="${w-10}" height="1.5" fill="${c===KEI?HAI:'#FFFDF855'}"/></g>`;
  s+=g;x+=w+(lean?78:3);});
 s+=lab('SHIRUNOERA SELECT',HAI,W-60,430,'end',12,5);
 return [W,H,`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${s}</svg>`];}
// 高校受験ホームのスマホ用（16:7）
function tileWide(){const W=1120,H=490;let s=`<rect width="${W}" height="${H}" fill="${SUMI}"/><rect x="28" y="28" width="${W-56}" height="${H-56}" fill="none" stroke="#3A3835"/>`;
 s+=`<text x="${W/2}" y="330" fill="${KAMI}" font-family="Bod" font-size="250" text-anchor="middle">H</text>`;
 SUB.forEach((c,i)=>{s+=`<rect x="${W/2-110+i*44}" y="74" width="36" height="5" fill="${c}"/>`;});
 s+=`<line x1="430" y1="372" x2="690" y2="372" stroke="#3A3835"/>`+lab('HIGH SCHOOL','#A9A398',W/2,410,'middle',15,6);
 return [W,H,`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${s}</svg>`];}
const jobs={'high-school-wide':tileWide(),hero:hero(),'high-school':tile('H','HIGH SCHOOL',true,true),university:tile('U','UNIVERSITY',false),'school-test':tile('T','SCHOOL TEST',false),certification:tile('C','CERTIFICATION',false),select:select()};
(async()=>{const b=await chromium.launch();
for(const [name,[W,H,svg]] of Object.entries(jobs)){const p=await b.newPage({viewport:{width:W,height:H}});
 await p.setContent(`<html><head><style>${css}</style></head><body style="--w:${W}px;--h:${H}px">${svg}</body></html>`);await p.evaluate(()=>document.fonts.ready);
 await p.screenshot({path:`${name}.png`});fs.writeFileSync(`${name}.svg`,svg);await p.close();}
await b.close();console.log('ok');})();
