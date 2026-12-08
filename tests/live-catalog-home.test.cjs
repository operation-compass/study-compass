'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('home-v2.html','utf8');
const model=html.split('// BEGIN CATALOG MODEL')[1].split('// END CATALOG MODEL')[0];
const ctx=vm.createContext({});vm.runInContext('const subjects=["国語","数学","英語","理科","社会"];'+model,ctx);
const question=(id,subject,major,minor)=>({id,subject,major,minor});
ctx.payload={schema:1,questions:[{...question('q1','社会','歴史','古代'),display_chapter:'原始・古代'},{...question('q2','社会','歴史','新単元'),display_chapter:'中世'},question('q3','英語','文法','過去形'),{...question('q4','社会','歴史','新単元'),display_chapter:'中世'}]};
vm.runInContext('var catalog=buildCatalog(payload)',ctx);
assert.equal(vm.runInContext('totalFor(catalog.units,"社会")',ctx),3);
assert.equal(vm.runInContext('totalFor(catalog.units,"社会","歴史","中世")',ctx),2);
assert.equal(vm.runInContext('totalFor(catalog.units,"社会","歴史",["原始・古代","中世"])',ctx),3);
assert.equal(vm.runInContext('totalFor(catalog.units,"社会","歴史",[])',ctx),0);
assert.equal(vm.runInContext('displayMinor(catalog.byQuestion.get("q1"))',ctx),"原始・古代");
assert.equal(vm.runInContext('displayMinor({subject:"社会",minor:"旧分類"})',ctx),"その他（分類確認中）");
assert(!html.includes("動画は準備中です"));
assert(html.includes('qs.append("range",selectionKey(path))'));
assert.equal(vm.runInContext('socialSectionKey({display_chapter:"原始・古代",display_section:"縄文時代"})',ctx),'["原始・古代","縄文時代"]');
ctx.sectionPool=[{display_chapter:"原始・古代",display_section:"弥生時代"},{display_chapter:"原始・古代",display_section:"縄文時代"},{display_chapter:"原始・古代",display_section:"縄文時代"},{display_chapter:"中世",display_section:"鎌倉時代"}];
assert.equal(vm.runInContext('sectionPool.filter(q=>socialRangeMatch(q,[socialSectionKey(sectionPool[1]),socialSectionKey(sectionPool[3])],[],"all")).length',ctx),3);
assert.equal(vm.runInContext('sectionPool.filter(q=>socialRangeMatch(q,[],["原始・古代"],"all")).length',ctx),3);
assert.equal(vm.runInContext('sectionGroups(sectionPool,socialChapterOrder["歴史"])[0][1][0][0]',ctx),"縄文時代");
assert.equal(vm.runInContext('socialRangeMatch({topic_name:"古代"},[],[],"古代")',ctx),true);
assert.equal(vm.runInContext('socialRangeMatch(sectionPool[0],["invalid"],["all"],"all")',ctx),false);
assert.equal(vm.runInContext('totalFor(catalog.units,"数学")',ctx),0);
assert.equal(vm.runInContext('currentQuestion("q1",{subject:"社会",major:"歴史",minor:"古代"},catalog.byQuestion)',ctx),true);
assert.equal(vm.runInContext('currentQuestion("withdrawn",{subject:"社会",major:"歴史",minor:"古代"},catalog.byQuestion)',ctx),false);
assert.equal(vm.runInContext('currentQuestion("q1",{subject:"社会",major:"歴史",minor:"新単元"},catalog.byQuestion)',ctx),false);
assert.throws(()=>vm.runInContext('buildCatalog({schema:1,questions:[payload.questions[0],payload.questions[0]]})',ctx));
assert.throws(()=>vm.runInContext('buildCatalog({schema:2,questions:[]})',ctx));
assert.equal(vm.runInContext('totalFor(buildCatalog({schema:1,questions:[]}).units,"社会")',ctx),0);
assert(html.includes('const KEY="shirunoera.learning.v1"'));
assert(html.includes('fetch("/api/question-catalog.json?display=2"'));
assert(!html.includes("2026年11月23日時点"));

ctx.multi=[...ctx.payload.questions,{...question('q5','社会','地理','世界'),display_chapter:'世界の諸地域',display_section:'アジア'},{...question('q6','社会','歴史','古代'),display_chapter:'原始・古代',display_section:'弥生時代'},question('q7','英語','文法','未来形'),question('q8','英語','語彙','動詞')];
assert.equal(vm.runInContext('selectionCount(selectionTree(multi,"社会"),new Set(leafNodes(selectionTree(multi,"社会")).map(n=>selectionKey(n.path))))',ctx),5);
assert.equal(vm.runInContext('selectionCount(selectionTree(multi,"社会"),new Set())',ctx),0);
assert.equal(vm.runInContext('JSON.stringify(compactSelection(selectionTree(multi,"社会"),new Set(leafNodes(selectionTree(multi,"社会")).filter(n=>n.path[0]==="歴史").map(n=>selectionKey(n.path)))))',ctx),'[["歴史"]]');
assert.equal(vm.runInContext('selectionCount(selectionTree(multi,"英語"),new Set([selectionKey(["文法","過去形"]),selectionKey(["語彙","動詞"])]))',ctx),2);
const worker=fs.readFileSync('worker.js','utf8');
// New explicitly named ancient civilization questions must route to their own section.
const exactMapText=worker.split('const SOCIAL_EXACT_UNIT = Object.freeze(')[1].split(');')[0];
const exactMap=JSON.parse(exactMapText);
assert.deepEqual(exactMap['歴史 / 古代文明と交流'],['原始・古代','古代文明と交流']);
assert.deepEqual(exactMap["歴史 / 宗教の成立と交流（古代）"],["原始・古代","宗教の成立と交流"]);
assert.deepEqual(exactMap["歴史 / 宗教の成立と交流（中世）"],["中世","宗教の成立と交流"]);
assert.deepEqual(exactMap["歴史 / 戦後世界と日本"],["戦後・現代","戦後世界と日本"]);
assert.deepEqual(exactMap["歴史 / 欧米の近代化"],["近代","欧米の近代化"]);
assert.deepEqual(exactMap['歴史 / 旧石器時代'],['原始・古代','旧石器時代']);
assert.deepEqual(exactMap['歴史 / 戦後の日本'],['戦後・現代','戦後の日本']);
const matcher=worker.slice(worker.indexOf('  function selectedRangeMatch('),worker.indexOf('  const params=new URLSearchParams(location.search);'));
vm.runInContext(matcher,ctx);
assert.equal(vm.runInContext('selectedRangeMatch({subject:"社会",field_name:"地理",display_chapter:"世界の諸地域",display_section:"アジア"},[["歴史"],["地理","世界の諸地域","アジア"]])',ctx),true);
assert.equal(vm.runInContext('selectedRangeMatch({subject:"社会",field_name:"地理",display_chapter:"世界の諸地域",display_section:"アジア"},[["歴史"],null,[]])',ctx),false);
assert.equal(vm.runInContext('selectedRangeMatch({subject:"英語",field_name:"文法",topic_name:"過去形"},[["文法","過去形"],["語彙","動詞"]])',ctx),true);
assert.equal(vm.runInContext('selectedRangeMatch({subject:"英語",field_name:"語彙",topic_name:"過去形"},[["文法","過去形"]])',ctx),false);
for(const script of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(script[1]);
console.log('PASS live catalog counts, new units, current ID matching, empty/error/duplicate cases and script syntax');


// Japanese display selection must not change raw learning-history identity.
ctx.japanese=[
 {id:'jp1',subject:'国語',major:'ことわざ',minor:'意味・用法',display_major:'語彙',display_minor:'ことわざ'},
 {id:'jp2',subject:'国語',major:'語彙',minor:'ことわざ',display_major:'語彙',display_minor:'ことわざ'}
];
vm.runInContext('var jpCatalog=buildCatalog({schema:1,questions:japanese})',ctx);
assert.equal(vm.runInContext('totalFor(jpCatalog.units,"国語","語彙","ことわざ")',ctx),2);
assert.equal(vm.runInContext('selectionCount(selectionTree(japanese,"国語"),new Set([selectionKey(["語彙","ことわざ"])]))',ctx),2);
assert.equal(vm.runInContext('currentQuestion("jp1",{subject:"国語",major:"ことわざ",minor:"意味・用法"},jpCatalog.byQuestion)',ctx),true);
assert.equal(vm.runInContext('currentQuestion("jp1",{subject:"国語",major:"語彙",minor:"ことわざ"},jpCatalog.byQuestion)',ctx),false);
ctx.quizJapanese={subject:'国語',field_name:'ことわざ',topic_name:'意味・用法',display_major:'語彙',display_minor:'ことわざ'};
assert.equal(vm.runInContext('selectedRangeMatch(quizJapanese,[["語彙","ことわざ"]],true)',ctx),true);
assert.equal(vm.runInContext('selectedRangeMatch(quizJapanese,[["ことわざ","意味・用法"]])',ctx),true);
assert.equal(vm.runInContext('selectedRangeMatch(quizJapanese,[["ことわざ","意味・用法"]],true)',ctx),false);
assert.equal(vm.runInContext('selectedRangeMatch(quizJapanese,[null,[]],true)',ctx),false);
console.log('PASS Japanese display-only selection, legacy range and history identity');

// v1 saved/linked classification is retained while v2 uses reviewed display names.
ctx.splitJapanese={subject:'国語',field_name:'語彙',topic_name:'四字熟語',display_major:'語彙',display_minor:'四字熟語・意味',legacy_display_major:'語彙',legacy_display_minor:'四字熟語'};
assert.equal(vm.runInContext('selectedRangeMatch(splitJapanese,[["語彙","四字熟語"]],"jp-v1")',ctx),true);
assert.equal(vm.runInContext('selectedRangeMatch(splitJapanese,[["語彙","四字熟語"]],"jp-v2")',ctx),false);
assert.equal(vm.runInContext('selectedRangeMatch(splitJapanese,[["語彙","四字熟語・意味"]],"jp-v2")',ctx),true);
assert.equal(vm.runInContext('selectedRangeMatch(splitJapanese,[["語彙","四字熟語・実践"]],"jp-v2")',ctx),false);
assert.equal(vm.runInContext('selectedRangeMatch(splitJapanese,[["語彙","四字熟語"]])',ctx),true);

// Exact labels for six remaining social sections. No fuzzy matching or ID changes.
assert.deepEqual(exactMap["地理 / 人口と社会"],["世界の諸地域","人口と社会"]);
assert.deepEqual(exactMap["地理 / 世界の産業と貿易"],["世界の諸地域","世界の産業と貿易"]);
assert.deepEqual(exactMap["地理 / 自然災害・防災"],["日本の地域的特色","自然災害・防災"]);
assert.deepEqual(exactMap["公民 / 憲法の基本原則"],["日本国憲法と人権","憲法の基本原則"]);
assert.deepEqual(exactMap["公民 / 三権分立"],["民主政治","三権分立"]);
assert.deepEqual(exactMap["歴史 / 原始・古代のまとめ"],["原始・古代","原始・古代のまとめ"]);
console.log('PASS six explicit social section aliases');
