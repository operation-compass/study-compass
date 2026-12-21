import test from 'node:test';
import assert from 'node:assert/strict';
import {plan, validateChangeFile, colLetter, groupAppends} from '../scripts/uni-db-apply.mjs';

const tabs = () => ({
  HOME: [['項目', '内容', '状態', '備考']],
  UNIT_MASTER: [['course_id', 'unit_id']],
  QUESTION_MASTER: [['question_id', 'version', 'unit_id', 'rights_status'], ['TEST-UNI-101-00000001', 2, 'TEST-UNI-JH-A08', 'PENDING'], ['TEST-UNI-101-00000005', 3, 'TEST-UNI-JH-A08', 'PENDING']],
  OPERATION_LOG: [['operation_id', 'question_id', 'publish_approved', 'note'], ['TEST-OP-1', 'TEST-UNI-101-00000001', false, '']],
});
const base = changes => ({operation_id: 'UNIDB-20261219-TEST', description: 'テスト', approved_by: '編集長', changes});

test('列名を正しく英字にする', () => { assert.equal(colLetter(0), 'A'); assert.equal(colLetter(25), 'Z'); assert.equal(colLetter(26), 'AA'); });

test('列の追加と値の変更を計画する（行番号でなくキーで探す）', () => {
  const p = plan(base([
    {type: 'add_column', tab: 'QUESTION_MASTER', column: 'scope_level'},
    {type: 'set', tab: 'QUESTION_MASTER', key_column: 'question_id', key: 'TEST-UNI-101-00000005', column: 'unit_id', expect: 'TEST-UNI-JH-A08', value: 'TEST-UNI-JH-A10'},
    {type: 'set', tab: 'QUESTION_MASTER', key_column: 'question_id', key: 'TEST-UNI-101-00000005', column: 'scope_level', expect: '', value: 'KYOTSU'},
  ]), tabs());
  assert.deepEqual(p.errors, []);
  assert.equal(p.adds[0].index, 4);
  assert.equal(p.sets[0].range, "'QUESTION_MASTER'!C3");
  assert.equal(p.sets[1].range, "'QUESTION_MASTER'!E3");
});

test('今の値が expect と違えばエラーにして書かない', () => {
  const p = plan(base([{type: 'set', tab: 'QUESTION_MASTER', key_column: 'question_id', key: 'TEST-UNI-101-00000005', column: 'unit_id', expect: 'TEST-UNI-JH-A09', value: 'TEST-UNI-JH-A10'}]), tabs());
  assert.equal(p.errors.length, 1); assert.equal(p.sets.length, 0);
});

test('既に反映済みなら変更不要（再実行しても二重に書かない）', () => {
  const t = tabs(); t.QUESTION_MASTER[2][2] = 'TEST-UNI-JH-A10';
  const p = plan(base([{type: 'set', tab: 'QUESTION_MASTER', key_column: 'question_id', key: 'TEST-UNI-101-00000005', column: 'unit_id', expect: 'TEST-UNI-JH-A08', value: 'TEST-UNI-JH-A10'},
    {type: 'append_row', tab: 'OPERATION_LOG', values: {operation_id: 'TEST-OP-1', note: 'x'}}]), t);
  assert.equal(p.sets.length, 0); assert.equal(p.appends.length, 0); assert.equal(p.same.length, 2);
});

test('キーが見つからない・重複する行はエラー', () => {
  const t = tabs(); t.QUESTION_MASTER.push(['TEST-UNI-101-00000001', 2, 'X', 'PENDING']);
  const p = plan(base([{type: 'set', tab: 'QUESTION_MASTER', key_column: 'question_id', key: 'TEST-UNI-101-00000001', column: 'unit_id', expect: 'TEST-UNI-JH-A08', value: 'Y'},
    {type: 'set', tab: 'QUESTION_MASTER', key_column: 'question_id', key: 'NONE', column: 'unit_id', expect: '', value: 'Y'}]), t);
  assert.equal(p.errors.length, 2);
});

test('公開承認・権利・監査チェックの列は書き換え禁止、対象外のタブも禁止', () => {
  assert.ok(validateChangeFile(base([{type: 'set', tab: 'QUESTION_MASTER', key_column: 'question_id', key: 'a', column: 'rights_status', expect: 'PENDING', value: 'OK'}])).some(e => e.includes('書き換え禁止')));
  assert.ok(validateChangeFile(base([{type: 'append_row', tab: 'OPERATION_LOG', values: {operation_id: 'x', publish_approved: 'TRUE'}}])).some(e => e.includes('書き換え禁止')));
  assert.deepEqual(validateChangeFile(base([{type: 'append_row', tab: 'OPERATION_LOG', values: {operation_id: 'x', publish_approved: 'FALSE'}}])), []);
  assert.ok(validateChangeFile(base([{type: 'add_column', tab: 'LAB_RECOVERY_TEST', column: 'x'}])).some(e => e.includes('対象外')));
  assert.ok(validateChangeFile({...base([]), operation_id: 'bad'}).length >= 2);
});

test('キー列そのものを書き換える（仮ID→正式ID）：書き込み後の照合・再実行でも行を見失わない', () => {
  const t = tabs(); t.QUESTION_MASTER[0].push('test_question_id');
  const cf = base([
    {type: 'set', tab: 'QUESTION_MASTER', key_column: 'question_id', key: 'TEST-UNI-101-00000005', column: 'test_question_id', expect: '', value: 'TEST-UNI-101-00000005'},
    {type: 'set', tab: 'QUESTION_MASTER', key_column: 'question_id', key: 'TEST-UNI-101-00000005', column: 'question_id', expect: 'TEST-UNI-101-00000005', value: 'UNI-101-00000005'},
  ]);
  const p = plan(cf, t);
  assert.deepEqual(p.errors, []);
  assert.deepEqual(p.sets.map(s => s.range), ["'QUESTION_MASTER'!E3", "'QUESTION_MASTER'!A3"]);
  t.QUESTION_MASTER[2][4] = 'TEST-UNI-101-00000005'; t.QUESTION_MASTER[2][0] = 'UNI-101-00000005';
  const after = plan(cf, t);
  assert.deepEqual(after.errors, []); assert.equal(after.sets.length, 0); assert.equal(after.same.length, 2);
});

test('版を上げる前の行を記録に保全する（書く前の値・版の確認つき）', () => {
  const t = tabs();
  const snap = v => ({type: 'append_row', tab: 'OPERATION_LOG', values: {operation_id: 'OP-5-REV04', question_id: 'TEST-UNI-101-00000005', publish_approved: 'FALSE'},
    snapshot: {tab: 'QUESTION_MASTER', key_column: 'question_id', key: 'TEST-UNI-101-00000005', into: 'note', prefix: '旧版=', require_version: v}});
  const p = plan(base([snap('3')]), t);
  assert.deepEqual(p.errors, []);
  assert.equal(p.appends[0].row[3], '旧版=["TEST-UNI-101-00000005",3,"TEST-UNI-JH-A08","PENDING"]');
  assert.equal(plan(base([snap('2')]), t).errors.length, 1);
  t.OPERATION_LOG.push(['OP-5-REV04', 'TEST-UNI-101-00000005', false, 'x']);
  assert.equal(plan(base([snap('2')]), t).same.length, 1);
});

test('非公開の変更は、ログ用の表示で値を伏せる', () => {
  const c = {type: 'set', tab: 'QUESTION_MASTER', key_column: 'question_id', key: 'TEST-UNI-101-00000005', column: 'unit_id', expect: 'TEST-UNI-JH-A08', value: 'ひみつ', _private: true};
  const p = plan(base([c]), tabs());
  assert.equal(p.sets[0].value, 'ひみつ'); assert.equal(p.sets[0].shown, '（非公開）'); assert.equal(p.sets[0].from, '（非公開）');
  const bad = plan(base([{...c, expect: 'ちがう'}]), tabs());
  assert.ok(!bad.errors[0].includes('ちがう') && !bad.errors[0].includes('TEST-UNI-JH-A08'));
  assert.ok(validateChangeFile({...base([c]), private_payload: {sheet_id: 'x', sha256: 'y'}}).length > 0);
});

test('新しい行は権利 PENDING で追加でき、それ以外の権利の値は拒む。重複確認の列を指定できる', () => {
  const row = r => ({type: 'append_row', tab: 'QUESTION_MASTER', values: {question_id: 'UNI-101-00000051', rights_status: r}});
  assert.deepEqual(validateChangeFile(base([row('PENDING')])), []);
  assert.equal(validateChangeFile(base([row('CLEARED')])).length, 1);
  const t = tabs(); t.UNIT_MASTER.push(['TEST-UNI', 'TEST-UNI-JH-A08']);
  const p = plan(base([{type: 'append_row', tab: 'UNIT_MASTER', key_column: 'unit_id', values: {course_id: 'TEST-UNI', unit_id: 'TEST-UNI-JH-A10'}},
    {type: 'append_row', tab: 'UNIT_MASTER', values: {course_id: 'TEST-UNI', unit_id: 'TEST-UNI-JH-A09'}}]), t);
  assert.equal(p.appends.length, 1); assert.equal(p.same.length, 1);
});

test('追記は表ごとにまとめ、表の中の順番を保つ（1行ずつ送らない）', () => {
  const g = groupAppends([{tab: 'QUESTION_MASTER', row: ['Q1']}, {tab: 'OPERATION_LOG', row: ['O1']}, {tab: 'QUESTION_MASTER', row: ['Q2']}, {tab: 'HOME', row: ['H1']}, {tab: 'OPERATION_LOG', row: ['O2']}]);
  assert.deepEqual(g, [['QUESTION_MASTER', [['Q1'], ['Q2']]], ['OPERATION_LOG', [['O1'], ['O2']]], ['HOME', [['H1']]]]);
});
