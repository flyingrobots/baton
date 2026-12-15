// Handwritten structural and semantic expectations. No Wesley or generator imports.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const truth = {
  nodes: {
    AssertionOccurrence: {id:'ID', root:'Atom'},
    Atom: {id:'ID', revision:'Revision', attempt:'ID', passed:'Boolean'},
    Observation: {id:'ID', source:'SourceRef', reports:'Atom',
      supports:'[AssertionOccurrence]', contradicts:'[AssertionOccurrence]'}
  },
  edges: {
    anchors:['AssertionOccurrence','root','Atom',false],
    reports:['Observation','reports','Atom',false],
    supports:['Observation','supports','AssertionOccurrence',true],
    contradicts:['Observation','contradicts','AssertionOccurrence',true]
  },
  operations: {
    assertReview:[{revision:'Revision',attempt:'ID',passed:'Boolean'},'AssertionOccurrence','claims.assert','create'],
    attachReceipt:[{claim:'ID',source:'SourceRef'},'Observation','claims.attach','create']
  },
  query:{assertion:[{id:'ID'},'AssertionOccurrence']}
};
const vectors = read('vectors.json');
const [assertion,attach,challenge,positive,first,pass,fail,negative,second] = vectors;
assert.equal(assertion.passed,true);
assert.equal(positive.passed,true);
assert.equal(negative.passed,false);
assert.equal(first.root,second.root);
assert.notEqual(first.id,second.id);
for (const [request,receipt,atom] of [[attach,pass,positive],[challenge,fail,negative]]) {
  assert.equal(request.source,receipt.source);
  assert.equal(receipt.reports,atom.id);
  assert.equal(atom.revision,assertion.revision);
  assert.equal(atom.attempt,assertion.attempt);
  assert.deepEqual(receipt.supports,atom.passed ? ['K','K2'] : []);
  assert.deepEqual(receipt.contradicts,atom.passed ? [] : ['K']);
}
const [profile, ...outputs] = process.argv.slice(2);
assert.deepEqual(read(profile),truth);
for (const path of outputs) assert.deepEqual(read(path),vectors);
