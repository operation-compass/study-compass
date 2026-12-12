'use strict';
const assert=require('node:assert/strict');
// Pin the historical accepted cohorts, not the entire expanding registry.
const MATH_IDS=Object.freeze([
 ...[119,120,160,161,183,184,185].map(n=>'SC-MAT-NUM-'+String(n).padStart(6,'0')),
 ...Array.from({length:23},(_,i)=>'SHR-HS-MAT-20261206-PAT-'+String(i+1).padStart(3,'0'))
]);
const SCIENCE_IDS=Object.freeze([30,31,32,34,35,36].map(n=>'SC-SCI-GAP32-'+String(n).padStart(6,'0')));
function selectCohort(registry,ids){
 const entries=Object.create(null);
 for(const id of ids){
  assert(Object.hasOwn(registry,id),'Missing accepted pilot ID: '+id);
  entries[id]=registry[id];
 }
 return Object.fromEntries(Object.keys(entries).sort().map(id=>[id,entries[id]]));
}
module.exports={MATH_IDS,SCIENCE_IDS,selectCohort};
