'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const html=fs.readFileSync('lessons.html','utf8');
const source=JSON.parse(fs.readFileSync('assets/editorial/lessons.json','utf8'));
const home=fs.readFileSync('home-v2.html','utf8');
const rows=source.lessons.filter(r=>r.web_enabled);
const genko=rows.find(r=>r.article_id==='EDIT-0001');
const independent=rows.find(r=>r.article_id===null);
const videoRow=rows.find(r=>r.video_url);
assert(rows.length>=23,'protect existing published units');
assert(genko&&genko.cover_url&&genko.cover_web_url&&independent&&videoRow);
const origin='https://test.invalid';
const url=r=>origin+'/lessons.html?'+new URLSearchParams({chapter:r.display_chapter,section:r.display_section});
const pathOf=r=>JSON.stringify([r.major,r.display_chapter,r.display_section]);
const key=r=>r.lesson_id||r.article_id;
assert.equal(new Set(rows.map(key)).size,rows.length);
assert.equal(new Set(rows.map(pathOf)).size,rows.length);
const counts=rows.map((_,i)=>[8,31,0,12,30][Math.min(i,4)]);
const questions=rows.flatMap((r,i)=>Array.from({length:counts[i]},(_,j)=>({id:'fixture-'+i+'-'+j,subject:r.subject,major:r.major,minor:r.display_section,display_chapter:r.display_chapter,display_section:r.display_section})));
const missing={display_chapter:'検証用章',display_section:'未掲載の検証単元'};
questions.push({id:'fixture-missing',subject:'社会',major:'歴史',minor:missing.display_section,...missing});
assert(questions.every(q=>['id','subject','major','minor'].every(k=>typeof q[k]==='string'&&q[k].trim())),'fixture must satisfy home catalog contract');
const catalog={schema:1,questions};
const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+WefkAAAAASUVORK5CYII=','base64');
const original=new URL(genko.cover_url,origin).href,light=new URL(genko.cover_web_url,origin).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 try{
 for(const width of [320,360,390,768,1280]){
  const context=await browser.newContext({viewport:{width,height:850}});
  const page=await context.newPage(),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>requests.push(r.url()));
  let lessons=source,feed=catalog,lessonStatus=200,feedStatus=200,failLight=false,failOriginal=false;
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.href===light||u.href===original){
    if(u.href===light?failLight:failOriginal)return route.abort();
    return route.fulfill({contentType:'image/png',body:pixel});
   }
   if(u.origin!==origin)return route.abort();
   if(u.pathname==='/lessons.html')return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
   if(u.pathname==='/high-school')return route.fulfill({contentType:'text/html; charset=utf-8',body:home});
   if(u.pathname==='/assets/editorial/lessons.json')return route.fulfill({status:lessonStatus,json:lessons});
   if(u.pathname==='/api/question-catalog.json')return route.fulfill({status:feedStatus,json:feed});
   return route.fulfill({status:404,body:''});
  });
  const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
  const ready=()=>page.waitForFunction(()=>document.querySelector('#status').textContent!=='解説と公開問題を確認しています。');
  const drillReady=()=>page.waitForFunction(()=>{const p=document.querySelector('#drill');return p&&!p.innerText.includes('公開問題数を確認中')});
  const open=async r=>{await page.goto(url(r));await ready()};
  const loadCover=async()=>{await page.locator('#editorial').scrollIntoViewIfNeeded();await page.locator('.article-cover img').scrollIntoViewIfNeeded()};
  const quiz=()=>page.locator('a[href^="/study.html?"]');
  const note=()=>page.locator('a[href^="https://note.com/"]');
  await page.goto(origin+'/lessons.html');await ready();
  assert.equal(await page.locator('.card').count(),rows.length);
  assert.deepEqual(await page.locator('.card .unit-title').allTextContents(),rows.map(r=>r.display_section));
  assert.deepEqual(await page.locator('.card-index').allTextContents(),rows.map((_,i)=>String(i+1).padStart(2,'0')));
  assert.equal(await page.locator('.card-body .button').count(),rows.length);
  assert.equal(await page.locator('.chapter-nav a').count(),new Set(rows.map(r=>r.display_chapter)).size);
  for(const grid of await page.locator('.grid').all())assert.equal(await grid.evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),width<=540?1:2);
  assert(await fit(),'list overflow '+width);
  await page.evaluate(()=>localStorage.setItem('shirunoera.learning.v1','{"answers":{"existing":{"correct":true}}}'));
  const history=await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1'));
  for(let i=0;i<rows.length;i++){
   const r=rows[i],n=counts[i];await open(r);await drillReady();
   assert.equal(await page.locator('#page-title').innerText(),r.display_section);
   assert.equal(await page.locator('#subtitle').innerText(),r.title);
   assert.equal(await page.locator('.points li').count(),r.points.length);
   assert.equal(await page.locator('.terms dt').count(),r.terms.length);
   assert.equal(await page.locator('.exam li').count(),r.exam_points.length);
   assert.deepEqual(await page.locator('.panel .section-label').allTextContents(),['01 / BASIC KNOWLEDGE','02 / STUDY DRILL','03 / EDITORIAL','04 / WEB LESSON']);
   assert.deepEqual(await page.locator('.section-nav a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href'))),['#basics','#drill','#editorial','#video']);
   assert.deepEqual(await page.locator('.detail-layout>.panel').evaluateAll(nodes=>nodes.map(a=>a.id)),['basics','drill','editorial','video']);
   assert.equal(await page.locator('.detail-layout').evaluate(e=>getComputedStyle(e).display),width<=700?'flex':'grid');
   for(const b of await page.locator('.section-nav a, .practice-choices a').evaluateAll(nodes=>nodes.map(a=>({height:a.getBoundingClientRect().height,width:a.getBoundingClientRect().width}))))assert(b.height>=44&&b.width>=44,'small tap target '+width);
   await page.locator('.section-nav a[href="#drill"]').click();assert.equal(new URL(page.url()).hash,'#drill');
   assert.equal(await page.locator('.unit-nav a').count(),(i>0?1:0)+(i<rows.length-1?1:0));
   if(r.article_id===null){assert.equal(await note().count(),0);assert.match(await page.locator('#editorial').innerText(),/特集記事は準備中/)}
   else if(r.article_published){assert.equal(await note().count(),1);assert.equal(await note().getAttribute('href'),r.note_url);assert.equal(await note().getAttribute('target'),'_blank');assert.equal(await note().getAttribute('rel'),'noopener noreferrer')}
   else {assert.equal(await note().count(),0);assert.match(await page.locator('#editorial').innerText(),/掲載確認中/)}
   assert.equal(await page.locator('iframe').count(),0);
   if(r.video_url){
    const before=requests.length;
    await page.getByRole('button',{name:'▶ 解説動画を表示',exact:true}).click();
    const embed='https://www.youtube-nocookie.com/embed/'+new URL(r.video_url).searchParams.get('v');
    assert.equal(await page.locator('.video-frame').getAttribute('src'),embed);
    assert(!requests.slice(0,before).some(v=>v===embed),'embed requested before click');
   }else assert.match(await page.locator('#video').innerText(),/動画解説は準備中/);
   if(r.cover_url&&r.article_published){
    assert.equal(await page.locator('.article-cover img').getAttribute('src'),new URL(r.cover_web_url||r.cover_url,origin).href);
    assert.equal(await page.locator('.article-cover img').getAttribute('alt'),r.cover_alt);
    assert.equal(await page.locator('.article-cover img').getAttribute('referrerpolicy'),'no-referrer');
    assert.equal(await page.locator('.article-cover figcaption').count(),1);
   }else if(r.article_id!==null)assert.equal(await page.locator('.editorial-mark').count(),1);
   const links=await quiz().evaluateAll(nodes=>nodes.map(a=>{const u=new URL(a.href);return [u.searchParams.get('count'),u.searchParams.get('range'),u.searchParams.get('subject')]}));
   const expected=n?[...[5,10,20].filter(k=>n>=k).map(String),'all']:[];
   assert.deepEqual(links,expected.map(k=>[k,pathOf(r),'社会']));
   if(n)assert.match(await page.locator('#drill').innerText(),new RegExp('ALL（'+n+'問）'));
   else assert.match(await page.locator('#drill').innerText(),/公開問題は準備中/);
   assert(await fit(),'detail overflow '+width+' '+r.display_section);
   assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1')),history);
  }
  // Primary image, original fallback, then text fallback. Test real error events with mocked requests.
  await open(genko);await loadCover();
  await page.waitForFunction(()=>{const p=document.querySelector('.article-cover img');return p&&p.complete&&p.naturalWidth>0});
  assert.equal(await page.locator('.article-cover img').getAttribute('src'),light);
  failLight=true;await open(genko);await page.locator('#editorial').scrollIntoViewIfNeeded();
  await page.waitForFunction(u=>{const p=document.querySelector('.article-cover img');return p&&p.src===u&&p.complete&&p.naturalWidth>0},original);
  assert.equal(await note().count(),1);
  failOriginal=true;await open(genko);await page.locator('#editorial').scrollIntoViewIfNeeded();
  await page.locator('.editorial-mark').waitFor();
  assert.equal(await page.locator('.article-cover').count(),0);assert.equal(await note().count(),1);
  failLight=failOriginal=false;
  for(const invalid of ['https://example.com/cover.png',original.replace('https://','http://'),original+'&token=unapproved']){
   lessons={...source,lessons:source.lessons.map(r=>r===genko?{...r,cover_url:invalid}:r)};
   await open(genko);assert.equal(await page.locator('.article-cover').count(),0);assert.equal(await page.locator('.editorial-mark').count(),1);
  }
  lessons={...source,lessons:source.lessons.map(r=>r===genko?{...r,cover_web_url:'https://example.com/unapproved.webp'}:r)};
  await open(genko);assert.equal(await page.locator('.article-cover img').getAttribute('src'),original);
  lessons=source;
  // Missing but catalogued unit, unknown unit, and explicitly disabled unit.
  await open(missing);await quiz().first().waitFor();assert.match(await page.locator('#page-title').innerText(),/準備中/);assert.equal(await quiz().count(),1);
  await open({...missing,display_section:'存在しない単元'});assert.equal(await quiz().count(),0);
  lessons={...source,lessons:source.lessons.map(r=>r===rows[0]?{...r,web_enabled:false}:r)};
  await open(rows[0]);assert.match(await page.locator('#page-title').innerText(),/準備中/);assert.equal(await note().count(),0);assert.equal(await quiz().count(),0);
  lessons={...source,lessons:source.lessons.map(r=>r===genko?{...r,article_published:false}:r)};
  await open(genko);assert.equal(await note().count(),0);assert.match(await page.locator('.unavailable').innerText(),/掲載確認中/);
  // An independent video can be added without an article.
  const videoId='abcdefghijk';
  lessons={...source,lessons:source.lessons.map(r=>r===independent?{...r,video_url:'https://www.youtube.com/watch?v='+videoId}:r)};
  await open(independent);assert.equal(await note().count(),0);assert.equal(await page.locator('iframe').count(),0);
  await page.getByRole('button',{name:'▶ 解説動画を表示',exact:true}).click();
  assert.equal(await page.locator('.video-frame').getAttribute('src'),'https://www.youtube-nocookie.com/embed/'+videoId);
  for(const invalid of ['javascript:alert(1)','https://example.com/watch?v='+videoId,'https://www.youtube.com/watch?v=bad']){
   lessons={...source,lessons:source.lessons.map(r=>r===independent?{...r,video_url:invalid}:r)};
   await open(independent);assert.equal(await page.locator('iframe').count(),0);assert.equal(await page.getByRole('button',{name:'▶ 解説動画を表示',exact:true}).count(),0);
  }
  // Preserve fail-closed association, ID and path checks.
  const changed=fields=>source.lessons.map(r=>r===independent?{...r,...fields}:r);
  for(const invalidRows of [changed({lesson_id:undefined}),changed({article_published:true}),changed({note_url:genko.note_url}),changed({cover_url:original}),changed({cover_web_url:genko.cover_web_url}),changed({article_id:genko.article_id,note_url:genko.note_url}),changed({display_chapter:genko.display_chapter,display_section:genko.display_section}),[...source.lessons,{...independent,...missing}],source.lessons.map(r=>r===genko?{...r,note_url:'javascript:alert(1)'}:r)]){
   lessons={...source,lessons:invalidRows};await open(independent);assert.match(await page.locator('#status').innerText(),/取得できません/);assert.equal(await note().count(),0);assert.equal(await page.locator('a[href^="javascript:"]').count(),0);
  }
  lessons={...source,lessons:[]};await page.goto(origin+'/lessons.html');await ready();assert.match(await page.locator('#status').innerText(),/準備中/);
  lessons=source;feedStatus=503;await open(rows[0]);await drillReady();assert.match(await page.locator('#drill').innerText(),/公開問題数を確認できません/);assert.equal(await quiz().count(),0);
  feedStatus=200;feed={...catalog,questions:[...catalog.questions,catalog.questions[0]]};await open(rows[0]);await drillReady();assert.match(await page.locator('#drill').innerText(),/公開問題数を確認できません/);assert.equal(await quiz().count(),0);
  feed=catalog;lessonStatus=503;await open(rows[0]);assert.match(await page.locator('#status').innerText(),/解説データを取得できません/);
  lessonStatus=200;
  await page.goto(origin+'/high-school');await page.locator('[data-subject="社会"]').click();
  await page.getByRole('button',{name:'歴史の単元を展開',exact:true}).click();
  await page.getByRole('button',{name:'原始・古代の単元を展開',exact:true}).click();
  await page.getByRole('link',{name:'縄文時代の解説へ',exact:true}).click();await ready();
  assert.equal(await page.locator('#page-title').innerText(),'縄文時代');
  assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1')),history);
  // Cross-major pilot: actual draft content is test-only; production JSON is untouched.
  const pilots=[{"row":{"lesson_id":"LESSON-GEO-0001","subject":"社会","major":"地理","display_chapter":"日本の地域的特色","display_section":"自然環境","title":"自然環境｜山と川、海がつくる日本の地形","summary":"日本の川・湖・海岸の特徴と、暖流・寒流、冬の季節風を地形や暮らしと結び付けて整理する。","overview":"日本は山地が多く、川は比較的短く勾配が急なものが多い。川が運ぶ土砂は山地の出口に扇状地、河口付近に三角州をつくることがある。谷が海に沈んでできたリアス海岸も見られる。湖や海峡は地図上の位置と結び付けて覚えよう。日本の周辺には暖流の黒潮・対馬暖流、寒流の親潮が流れる。冬には大陸から吹く季節風が日本海上で水蒸気を受け取り、雪雲を発達させる。こうした自然条件は農業や生活にも関係する。","points":["日本の川は短く急勾配のものが多い。流域面積が最も広い川は利根川。","扇状地は山地から平地へ川が出る所に形成され、水はけのよい土地では果樹栽培が行われる。","三角州は河口付近に土砂が堆積してできる。リアス海岸は谷が沈水してできた入り組んだ海岸。","琵琶湖は滋賀県にある日本最大の湖。霞ヶ浦（西浦）は茨城県南東部にある。","瀬戸内海は本州・四国・九州に囲まれる。関門海峡は本州と九州、宗谷海峡は北海道とサハリンの間。","黒潮は日本の南岸に沿って流れる暖流。対馬暖流は対馬海峡を通って日本海に入る。","親潮は千島列島沿いを南下する寒流で、北海道・東北の太平洋側に影響する。","冬の日本海側では季節風が海から熱や水蒸気を受け取り、雪雲が発達する。"],"article_id":null,"note_url":null,"article_published":false,"web_enabled":true,"cover_url":"","cover_alt":"","video_url":"","terms":[{"term":"流域面積","meaning":"川とその支流へ雨水などが集まる範囲の面積。川の長さとは別の指標。"},{"term":"利根川","meaning":"関東地方を流れる河川。流域面積は16,840平方キロメートルで国内最大。"},{"term":"扇状地","meaning":"川が山地から平地へ流れ出る所で砂れきなどが堆積した扇形の地形。"},{"term":"三角州","meaning":"河口付近に川の運んだ砂や泥が堆積してできる低平な地形。"},{"term":"リアス海岸","meaning":"谷が海に沈み、湾と岬が複雑に入り組んだ海岸。"},{"term":"琵琶湖","meaning":"滋賀県にある日本最大の湖。"},{"term":"霞ヶ浦（西浦）","meaning":"茨城県南東部に広がる湖。"},{"term":"瀬戸内海・海峡","meaning":"瀬戸内海は本州・四国・九州に囲まれた内海。関門海峡は本州と九州、宗谷海峡は北海道とサハリンの間。"},{"term":"黒潮（日本海流）","meaning":"日本の南岸に沿って流れる暖流。"},{"term":"対馬暖流（対馬海流）","meaning":"黒潮系の水が対馬海峡から日本海に流入する暖流。"},{"term":"親潮（千島海流）","meaning":"千島列島に沿って南下し、日本の東まで達する寒流。"},{"term":"季節風","meaning":"季節によって主な風向が変わる風。冬の日本では北西寄りの風が吹きやすい。"}],"exam_points":["川の長さと流域面積を混同しない。利根川は流域面積が国内最大。","扇状地は山地の出口、三角州は河口付近。地形の形成場所と仕組みを区別する。","扇状地で果樹栽培が行われる理由の一つは水はけのよさ。すべての扇状地が果樹園になるわけではない。","リアス海岸は谷の沈水で形成された入り組んだ海岸。","琵琶湖＝滋賀県・国内最大、霞ヶ浦（西浦）＝茨城県。","瀬戸内海、関門海峡、宗谷海峡の位置を白地図で確認する。","黒潮・対馬暖流は暖流、親潮は寒流。流れる方向と海域を整理する。","冬の季節風→日本海から熱・水蒸気→雪雲発達という順序で説明する。"],"sources":["https://www.mlit.go.jp/river/pamphlet_jirei/bousai/saigai/kiroku/suigai/suigai_3-1-2.html","https://www.gsi.go.jp/kikaku/tenkei_kasen.html","https://www.gsi.go.jp/bousaichiri/Photo_reading_00017.html","https://www.ktr.mlit.go.jp/river/bousai/river_bousai00000009.html","https://www.kkr.mlit.go.jp/biwako/aquabiwa/aqua/lake.html","https://www.mlit.go.jp/river/toukei_chousa/kasen/jiten/nihon_kawa/0302_kasumi/0302_kasumi_00.html","https://www.env.go.jp/water/heisa/heisa_net/setouchiNet/seto/g2/g2cat01/","https://www.pa.qsr.mlit.go.jp/kanmon/about/index_kaikyou.html","https://www.mof.go.jp/public_relations/finance/202601/202601n.html","https://www.data.jma.go.jp/kaiyou/data/db/kaikyo/knowledge/kuroshio.html","https://www.data.jma.go.jp/kaiyou/data/db/maizuru/knowledge/tsushima_current.html","https://www.data.jma.go.jp/kaiyou/data/db/hakodate/knowledge/oyashio.html","https://www.data.jma.go.jp/cpd/j_climate/tohoku/winter.html"]},"count":16},{"row":{"lesson_id":"LESSON-CIV-0001","subject":"社会","major":"公民","display_chapter":"日本国憲法と人権","display_section":"基本的人権","title":"基本的人権｜自分らしく生きるための権利","summary":"自由に考え、学び、働き、政治に参加できるのはなぜか。日本国憲法が保障する人権の分類と、互いの権利を尊重する仕組みを整理する。","overview":"基本的人権とは、人が人間らしく生きるための基本的な権利である。日本国憲法はその保障を基本原理の一つとし、個人の尊重を重視する。入試では、不当な干渉を受けない自由権、差別されない平等権、生活の保障を求める社会権、政治に参加する参政権、権利の実現・救済を求める請求権を区別する。人権は互いに尊重される必要があり、衝突する場合は公共の福祉の観点から調整する。社会の変化に伴って重視されるプライバシーや知る権利にも注目しよう。","points":["第11条は基本的人権を保障し、第13条は個人の尊重を定める。","第14条は法の下の平等。バリアフリーは社会参加を妨げる障壁を取り除く取り組みである。","自由権には思想・良心、信教、表現、職業選択などの自由がある。","社会権には生存権、教育を受ける権利、勤労の権利、労働三権などがある。","参政権は政治に参加する権利。請求権には請願権や裁判を受ける権利などがある。","公共の福祉は人権相互の調整に関わる。財産権の内容もこれに適合するよう法律で定める。","プライバシーの権利や知る権利は、憲法にその名称が明記されていない新しい人権として学ぶ。","児童の権利に関する条約は1989年に国連総会で採択され、子どもの権利を国際的に保障する。"],"article_id":null,"note_url":null,"article_published":false,"web_enabled":true,"cover_url":"","cover_alt":"","video_url":"","terms":[{"term":"基本的人権（きほんてきじんけん）","meaning":"人が人間らしく生きるための基本的な権利。"},{"term":"自由権（じゆうけん）","meaning":"国などから不当に干渉されずに生きる権利。精神・身体・経済活動の自由に分けて学ぶ。"},{"term":"平等権（びょうどうけん）","meaning":"合理的な理由のない差別を受けない権利。憲法第14条と結び付ける。"},{"term":"社会権（しゃかいけん）","meaning":"人間らしい生活を送るために国に保障を求める権利。生存権などを含む。"},{"term":"参政権（さんせいけん）","meaning":"政治に参加するための権利。選挙権などが代表例。"},{"term":"請求権（せいきゅうけん）","meaning":"国に権利の実現や救済を求める権利。請願権や裁判を受ける権利など。"},{"term":"公共の福祉（こうきょうのふくし）","meaning":"互いの人権を尊重し、権利の衝突を調整するための考え方。"},{"term":"生存権（せいぞんけん）","meaning":"憲法第25条が保障する、人間らしい生活を営むための権利。"},{"term":"労働三権（ろうどうさんけん）","meaning":"労働者が団結する権利、使用者と交渉する権利、争議行為など団体で行動する権利。"},{"term":"政教分離（せいきょうぶんり）","meaning":"国家と宗教の結び付きを制限し、信教の自由を保障する原則。"},{"term":"プライバシーの権利","meaning":"私生活をみだりに公開されないなど、私生活上の自由を守る権利。"},{"term":"知る権利（しるけんり）","meaning":"情報を受け取って社会や政治を判断するために重要な権利。行政文書の開示請求制度とも関連する。"}],"exam_points":["第14条＝法の下の平等、第19条＝思想・良心、第20条＝信教・政教分離、第21条＝表現の自由。条文と具体例をセットで覚える。","第25条＝生存権、第26条＝教育を受ける権利、第27条＝勤労の権利と義務、第28条＝労働三権。これらは社会権に関わる。","ストライキなどの争議行為は団体行動権。団結権・団体交渉権と区別する。","請願権は第16条、裁判を受ける権利は第32条。どちらも請求権として学ぶ。自己に不利益な供述を強制されない保障は第38条で、黙秘権と関係する。","表現の自由は多様な意見を交換し、民主政治を支える。信教の自由は信じる・信じない自由を含む。","財産権は第29条。公共の福祉は権利を自由に取り上げる理由ではなく、人権の調整に関わる。","プライバシーの権利・知る権利は憲法に名称が明記されていない。情報公開制度には非開示となる情報もある。","段差の解消などはバリアフリー。児童の権利に関する条約は1989年採択、1990年発効。日本は1994年批准。"],"sources":["https://www.shugiin.go.jp/Internet/itdb_annai.nsf/html/statics/shiryo/dl-constitution.htm","https://laws.e-gov.go.jp/law/321CONSTITUTION","https://www.mofa.go.jp/mofaj/gaiko/jido/index.html","https://www.mlit.go.jp/sogoseisaku/barrierfree/sosei_barrierfree_tk_000014.html","https://www.mlit.go.jp/appli/file000011.html","https://laws.e-gov.go.jp/law/411AC0000000042"]},"count":26}];
  const pilotRows=pilots.map(p=>p.row);
  const pilotQuestions=pilots.flatMap(({row:r,count})=>Array.from({length:count},(_,i)=>({id:r.lesson_id+'-fixture-'+i,subject:r.subject,major:r.major,minor:r.display_section,display_chapter:r.display_chapter,display_section:r.display_section})));
  // Same chapter/section in another field must never leak counts or navigation.
  const collision={...pilotRows[0],lesson_id:'LESSON-GEO-9999',display_chapter:rows[0].display_chapter,display_section:rows[0].display_section};
  lessons={...source,lessons:[...source.lessons,...pilotRows,collision]};
  feed={...catalog,questions:[...catalog.questions,...pilotQuestions,{id:'collision-1',subject:'社会',major:'地理',minor:collision.display_section,display_chapter:collision.display_chapter,display_section:collision.display_section}]};
  const majorUrl=r=>origin+'/lessons.html?'+new URLSearchParams({major:r.major,chapter:r.display_chapter,section:r.display_section});
  await page.goto(origin+'/lessons.html');await ready();assert.equal(await page.locator('.card').count(),rows.length);
  assert.equal(await page.locator('.major-nav a').count(),3);
  for(const {row:r,count} of pilots){
   await page.locator('.major-nav a').filter({hasText:new RegExp('^'+r.major+'.click();await ready();
   assert.equal(await page.locator('.card').count(),r.major==='地理'?2:1);
   assert.equal(await page.locator('#major-trail').innerText(),r.major);
   assert(await fit());
   await page.goto(majorUrl(r));await ready();await drillReady();
   assert.equal(await page.locator('#page-title').innerText(),r.display_section);
   assert.equal(await page.locator('.terms dt').count(),12);
   assert.equal(await note().count(),0);
   assert.equal(await page.locator('.back-link').getAttribute('href'),'/lessons.html?'+new URLSearchParams({major:r.major}));
   const ranges=await quiz().evaluateAll(nodes=>nodes.map(a=>{const u=new URL(a.href);return [u.searchParams.get('range'),u.searchParams.get('count')]}));
   assert.deepEqual(ranges,[...[5,10,20].filter(n=>n<=count).map(String),'all'].map(n=>[pathOf(r),n]));
   assert.match(await page.locator('#drill').innerText(),new RegExp('ALL（'+count+'問）'));
   assert(await fit());
   for(const href of await page.locator('.unit-nav a').evaluateAll(nodes=>nodes.map(a=>a.href)))assert.equal(new URL(href).searchParams.get('major'),r.major);
   await page.goto(origin+'/lessons.html');await ready();
  }
  await page.goto(majorUrl(collision));await ready();await drillReady();assert.equal(await quiz().count(),1);assert.equal(new URL(await quiz().first().getAttribute('href'),origin).searchParams.get('range'),pathOf(collision));
  await open(rows[0]);await drillReady();assert.match(await page.locator('#drill').innerText(),/ALL（8問）/);
  await page.goto(origin+'/lessons.html?major=invalid&chapter='+encodeURIComponent(collision.display_chapter)+'&section='+encodeURIComponent(collision.display_section));await ready();assert.equal(await quiz().count(),0);assert.match(await page.locator('#status').innerText(),/分野を確認できません/);
  lessons={...source,lessons:[...source.lessons,{...pilotRows[0],lesson_id:'LESSON-CIV-9999'}]};await page.goto(origin+'/lessons.html');await ready();assert.match(await page.locator('#status').innerText(),/取得できません/);
  assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1')),history);
  console.log('PASS social major isolation '+width+'px');
  assert.deepEqual(errors,[]);await context.close();
  console.log('PASS '+width+'px: '+rows.length+' lessons and failure fixtures');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
)}).click();await ready();
   assert.equal(await page.locator('.card').count(),r.major==='地理'?2:1);
   assert.equal(await page.locator('#major-trail').innerText(),r.major);
   assert(await fit());
   await page.goto(majorUrl(r));await ready();await drillReady();
   assert.equal(await page.locator('#page-title').innerText(),r.display_section);
   assert.equal(await page.locator('.terms dt').count(),12);
   assert.equal(await note().count(),0);
   assert.equal(await page.locator('.back-link').getAttribute('href'),'/lessons.html?'+new URLSearchParams({major:r.major}));
   const ranges=await quiz().evaluateAll(nodes=>nodes.map(a=>{const u=new URL(a.href);return [u.searchParams.get('range'),u.searchParams.get('count')]}));
   assert.deepEqual(ranges,[...[5,10,20].filter(n=>n<=count).map(String),'all'].map(n=>[pathOf(r),n]));
   assert.match(await page.locator('#drill').innerText(),new RegExp('ALL（'+count+'問）'));
   assert(await fit());
   for(const href of await page.locator('.unit-nav a').evaluateAll(nodes=>nodes.map(a=>a.href)))assert.equal(new URL(href).searchParams.get('major'),r.major);
   await page.goto(origin+'/lessons.html');await ready();
  }
  await page.goto(majorUrl(collision));await ready();await drillReady();assert.equal(await quiz().count(),1);assert.equal(new URL(await quiz().first().getAttribute('href'),origin).searchParams.get('range'),pathOf(collision));
  await open(rows[0]);await drillReady();assert.match(await page.locator('#drill').innerText(),/ALL（8問）/);
  await page.goto(origin+'/lessons.html?major=invalid&chapter='+encodeURIComponent(collision.display_chapter)+'&section='+encodeURIComponent(collision.display_section));await ready();assert.equal(await quiz().count(),0);assert.match(await page.locator('#status').innerText(),/分野を確認できません/);
  lessons={...source,lessons:[...source.lessons,{...pilotRows[0],lesson_id:'LESSON-CIV-9999'}]};await page.goto(origin+'/lessons.html');await ready();assert.match(await page.locator('#status').innerText(),/取得できません/);
  assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1')),history);
  console.log('PASS social major isolation '+width+'px');
  assert.deepEqual(errors,[]);await context.close();
  console.log('PASS '+width+'px: '+rows.length+' lessons and failure fixtures');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
