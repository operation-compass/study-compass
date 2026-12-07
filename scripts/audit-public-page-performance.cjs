'use strict';
// Read-only audit of the public site, with bounded downloads and no question content in logs.
const fs=require('node:fs'),{performance}=require('node:perf_hooks'),{spawnSync}=require('node:child_process');
const base='https://shirunoera.occompass-info.workers.dev';
const median=xs=>xs.slice().sort((a,b)=>a-b)[Math.floor(xs.length/2)];
const targets=[
 ['home',base+'/high-school'],['lessonHtml',base+'/lessons.html'],
 ['lessonData',base+'/assets/editorial/lessons.json'],['fullCatalog',base+'/api/question-catalog.json?display=1'],
 ['lessonCounts',base+'/api/lesson-counts.json'],['homeImage',base+'/assets/portal/high-school.webp']
];
const lessons=JSON.parse(fs.readFileSync('assets/editorial/lessons.json','utf8')).lessons;
for(const row of lessons.filter(r=>r.web_enabled&&r.article_published)){
 const u=new URL(row.cover_url);
 if(u.origin!=='https://assets.st-note.com'||!/^\/production\/uploads\/images\/\d+\/rectangle_large_type_2_[a-f0-9]{32}\.(png|jpe?g|webp)$/.test(u.pathname)||u.search!=='?fit=bounds&quality=85&width=1280')throw Error('Unexpected public cover URL');
 targets.push(['cover-'+row.article_id,u.href]);
 if(row.cover_web_url&&/^\/assets\/editorial\/[a-z0-9][a-z0-9-]*\.webp$/.test(row.cover_web_url))targets.push(['optimized-'+row.article_id,base+row.cover_web_url]);
}
const results=[];
for(const [name,url] of targets){
 const samples=[];
 for(let i=0;i<3;i++){
  const p=spawnSync('curl',['--compressed','--silent','--show-error','--fail','--proto','=https','--connect-timeout','8','--max-time','15','--max-filesize','6000000','--output','/dev/null','--write-out','%{http_code} %{size_download} %{time_starttransfer} %{time_total}',url],{encoding:'utf8',timeout:17000,maxBuffer:65536});
  const parts=p.stdout.trim().split(/\s+/).map(Number);
  if(!p.error&&p.status===0&&parts.length===4&&parts[0]===200&&parts.every(Number.isFinite))samples.push(parts);
 }
 const result=samples.length===3?{resource:name,status:'ok',samples:3,downloadBytes:median(samples.map(x=>x[1])),ttfbSeconds:median(samples.map(x=>x[2])),totalSeconds:median(samples.map(x=>x[3]))}:{resource:name,status:'incomplete',successfulSamples:samples.length};
 results.push(result);console.log('PERF_SAMPLE '+JSON.stringify(result));
}
console.log('PERF_AUDIT '+JSON.stringify({results,note:'Compressed transfer bytes and CI runner network timing; no browser paint measurement. Read-only; no image transformation.'}));
