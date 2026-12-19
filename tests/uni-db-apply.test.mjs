import test from 'node:test';
import assert from 'node:assert/strict';
import {plan, validateChangeFile, colLetter} from '../scripts/uni-db-apply.mjs';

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
