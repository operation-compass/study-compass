// 正答の読み取り：選択肢の文と一致すればその文、なければ A〜D を選択肢の位置として読む。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src=fs.readFileSync('worker.js','utf8'),api=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport {parsePublicCsv,PUBLIC_HEADER};').toString('base64'));
const parse=(choices,correct)=>api.parsePublicCsv(api.PUBLIC_HEADER+'\n'+['T-1','v1','理科','中1','物理','力・運動','4択','問題',...choices,correct,'解説','https://example.org'].join(',')+'\n')[0].answer;
test('選択肢の文が「A」「B」のときは、文で正解を決める',()=>{
  assert.equal(parse(['B','同じ','比較できない','A'],'A'),'A');
  assert.equal(parse(['C','A','B','AとB'],'C'),'C');
  assert.equal(parse(['A','B','同じ','判断不能'],'A'),'A');
});
test('選択肢の文にないときは、A〜Dを位置として読む',()=>{
  assert.equal(parse(['ア','イ','ウ','エ'],'B'),'イ');
  assert.equal(parse(['ア','イ','ウ','エ'],'d'),'エ');
  assert.equal(parse(['ア','イ','ウ','エ'],'ウ'),'ウ');
});
test('公開中の8問は、解説どおりの正解になる',()=>{
  const by=new Map(api.parsePublicCsv(fs.readFileSync('data/published/questions.csv','utf8')).map(q=>[q.id,q.answer]));
  for(const [id,a] of Object.entries({'SHR-HS-SCI-20261205-FOR-004':'A','SHR-HS-SCI-20261205-STR-020':'A','SHR-HS-SCI-20261205-IGN-025':'B','SHR-HS-SCI-20261205-FOR-027':'A','SHR-HS-SCI-20261205-CON-010':'A','SC-JPN-DAT-20261205-001':'C','SC-SCI-GAP36-000111':'A','SC-MAT-GAP22-000005':'a'}))if(by.has(id))assert.equal(by.get(id),a,id);
});
