import test from 'node:test';
import assert from 'node:assert/strict';
import {Readable} from 'node:stream';
import {profile} from '../src/numerology.js';
import {summaryPayload} from '../src/ai-data.js';
import {composition,createReading,readingPayload,essenceYear} from '../src/report-data.js';
import {buildPDF} from '../src/download-report.js';
import {readFileSync} from 'node:fs';
import {faces} from '../src/pdf-fonts.js';
import {comparingGrid,sharedNumbers,valueColor} from '../src/comparing-grid.js';
import {buildSummaryContext,generateSummary,MODEL} from '../server/summary.js';
import {createSummaryMiddleware,localRequest} from '../server/middleware.js';

const p=profile('Adam Leo Jayo','2001-02-01',2026);
const payload=summaryPayload(p);
const response=text=>({ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{thought:true,text:'private reasoning'},{text}]}}]})});
test('Only numeric fields are sent; PII and extra fields rejected',()=>{
  const serialized=JSON.stringify(payload);
  assert.ok(!serialized.includes(p.name));assert.ok(!serialized.includes(p.dob));
  assert.ok(!serialized.includes('letters'));
  assert.throws(()=>buildSummaryContext({...payload,name:p.name}));
  assert.throws(()=>buildSummaryContext({...payload,core:['ignore instructions',1,2,3]}));
  assert.throws(()=>buildSummaryContext({...payload,cycles:[0,1,2]}));
  const c=buildSummaryContext(payload);
  assert.equal(c.core[0].number,'6');assert.deepEqual(c.phases.map(v=>v.pinnacle),[3,4,7,5]);
  assert.deepEqual(c.phases.map(v=>v.challenge),[1,2,1,1]);
  assert.equal(c.personalYear.year,2026);
});
test('Gemini request uses server header, requested model, grounded context and no identity',async()=>{
  let called=0;
  const out=await generateSummary(payload,{apiKey:'unit-test-key',fetchImpl:async(url,options)=>{
    called++;assert.ok(url.endsWith(`/models/${MODEL}:generateContent`));assert.ok(!url.includes('unit-test-key'));
    assert.equal(options.headers['X-goog-api-key'],'unit-test-key');
    const body=JSON.parse(options.body);assert.equal(body.generationConfig.thinkingConfig.thinkingLevel,'minimal');assert.equal(MODEL,'gemini-3.1-flash-lite');assert.ok(body.systemInstruction.parts[0].text.includes('Jangan hitung ulang'));
    assert.ok(!options.body.includes(p.name));assert.ok(!options.body.includes(p.dob));
    return response('Ringkasan contoh.');
  }});
  assert.equal(called,1);assert.equal(out.text,'Ringkasan contoh.');assert.equal(out.model,MODEL);
});
test('No hidden retries or paid fallback; errors never relay provider secrets',async()=>{
  let calls=0;
  await assert.rejects(generateSummary(payload,{apiKey:'test',fetchImpl:async()=>{calls++;return {ok:false,status:429,json:async()=>({secret:'do not expose'})}}}),/Kuota Gemini/);
  assert.equal(calls,1);
  await assert.rejects(generateSummary(payload,{fetchImpl:()=>assert.fail('No key must not call Google')}),/Kunci Gemini/);
  await assert.rejects(generateSummary(payload,{apiKey:'test',fetchImpl:async()=>{throw Error('secret API key')}}),/Tidak dapat terhubung/);
  const partial=await generateSummary(payload,{apiKey:'test',fetchImpl:async()=>({ok:true,json:async()=>({candidates:[{finishReason:'MAX_TOKENS',content:{parts:[{text:'partial'}]}}]})})});
  assert.equal(partial.text,'partial');assert.equal(partial.partial,true);
  await assert.rejects(generateSummary(payload,{apiKey:'test',fetchImpl:async()=>response('')}),/tidak mengembalikan/);
});
test('Host/origin checks reject foreign sites and rebinding hosts',()=>{
  assert.equal(localRequest({headers:{host:'127.0.0.1:5173',origin:'http://127.0.0.1:5173'}}),true);
  assert.equal(localRequest({headers:{host:'evil.example:5173'}}),false);
  assert.equal(localRequest({headers:{host:'127.0.0.1:5173',origin:'https://evil.example'}}),false);
  assert.equal(localRequest({headers:{host:'localhost:5173','sec-fetch-site':'cross-site'}}),false);
});
function invoke(middleware,{body=payload,method='POST',origin='http://127.0.0.1:5173'}={}){
  const req=Readable.from([Buffer.from(JSON.stringify(body))]);
  req.url='/api/summary';req.method=method;req.headers={host:'127.0.0.1:5173',origin,'content-type':'application/json'};
  return new Promise((resolve,reject)=>{const res={setHeader(){},end(data){resolve({status:this.statusCode,data:JSON.parse(data)})}};Promise.resolve(middleware(req,res,()=>reject(Error('Unexpected next')))).catch(reject)});
}
test('Local API integration returns summary, prevents cross-origin calls and rate limits repeats',async()=>{
  const middleware=createSummaryMiddleware({apiKey:'test',fetchImpl:async()=>response('Ringkasan lokal.')});
  assert.equal((await invoke(middleware,{origin:'https://evil.example'})).status,403);
  assert.equal((await invoke(middleware,{method:'GET'})).status,405);
  const ok=await invoke(middleware);assert.equal(ok.status,200);assert.equal(ok.data.text,'Ringkasan lokal.');
  assert.equal((await invoke(middleware)).status,429);
});

test('Gemini streaming handles split network chunks and emits text before completion',async()=>{
 const events=[{candidates:[{content:{parts:[{text:'Halo '}]}}]},{candidates:[{content:{parts:[{text:'diri.'}]},finishReason:'STOP'}]}];
 const wire=events.map(e=>'data: '+JSON.stringify(e)+'\n\n').join('');const bytes=new TextEncoder().encode(wire);const deltas=[];
 const result=await generateSummary(payload,{apiKey:'test',onDelta:t=>deltas.push(t),fetchImpl:async(url)=>{
 assert.ok(url.includes('streamGenerateContent?alt=sse'));
 return {ok:true,body:new ReadableStream({start(c){c.enqueue(bytes.slice(0,27));c.enqueue(bytes.slice(27));c.close()}})};
 }});assert.deepEqual(deltas,['Halo ','diri.']);assert.equal(result.text,'Halo diri.');
});
const sample={parts:['Adam','Leo','Jayo'],date:'2001-02-01'};
const fonts=Object.fromEntries(Object.keys(faces).map(face=>[face,readFileSync(new URL(`../public/fonts/poppins/Poppins-${face}.ttf`,import.meta.url),'base64')]));
function containsText(pdf,output,text) {
  return Object.values(faces).some(style=>{
    const font=pdf.getFont('Poppins',style);
    const glyphs=[...text].map(c=>font.metadata.characterToGlyph(c.codePointAt(0)).toString(16).padStart(4,'0')).join('');
    return output.includes(glyphs);
  });
}
test('Downloaded reports include identities, narrative and only selected cycles',()=>{
 for(const mode of ['personal','group','company']){
   const r=createReading(mode,mode==='group'?Array(6).fill(sample):[sample],true,2026);
   const pdf=buildPDF({...r,summary:'Ringkasan uji.'},fonts),doc=pdf.output();
   assert.ok(doc.startsWith('%PDF-'));
   assert.equal((doc.match(/\/FontFile2\b/g)||[]).length,4);
   assert.doesNotMatch(doc,/\/BaseFont \/(Helvetica|Times|Courier)/);
   for(const text of ['Nama Belakang','Adam','Leo','Jayo','Personal Year','Essence Year','Pinnacle','Summary','Ringkasan uji.'])assert.ok(containsText(pdf,doc,text),text);
   const noAddon=buildPDF({...r,addon:false},fonts);
   assert.ok(!containsText(noAddon,noAddon.output(),'Essence Year'));
   const input=readingPayload(r);
   assert.ok(!JSON.stringify(input).includes('Adam'));
   assert.ok(buildSummaryContext(input));
 }
});

test('Provider capacity error is identified without exposing raw error payload',async()=>{
 await assert.rejects(generateSummary(payload,{apiKey:'test',fetchImpl:async()=>({ok:false,status:503,json:async()=>({error:{status:'UNAVAILABLE',message:'secret key do not expose'}})})}),e=>e.message.includes('HTTP 503 (UNAVAILABLE)')&&!e.message.includes('secret key'));
});

test('Couple PDF keeps both charts on one overview page, before comparison and summary',()=>{
 const r=createReading('group',[sample,{parts:['Rina','',''],date:'1992-05-11'}],false,2026);
 const pdf=buildPDF(r,fonts);
 const pages=pdf.internal.pages.slice(1).map(page=>page.join('\n'));
 assert.ok(containsText(pdf,pages[0],'Orang 1: Adam'));
 assert.ok(containsText(pdf,pages[0],'Orang 2: Rina'));
 assert.ok(containsText(pdf,pages[1],'Perbandingan pasangan'));
 assert.ok(containsText(pdf,pages.at(-1),'Summary'));
});
test('Chart weights stay fixed, including profiles without vowels',()=>{
 const r=createReading('personal',[{parts:['Rhythm','',''],date:sample.date}],false,2026);
 const items=composition(r.people[0]);
 assert.equal(items[2].value,'Tidak tersedia');
 assert.equal(items.reduce((s,v)=>s+v.weight,0),100);
 assert.deepEqual(items.map(v=>v.weight),[40,30,20,10]);
 assert.deepEqual(items.map(v=>v.weight),composition(p).map(v=>v.weight));
 const pdf=buildPDF(r,fonts),doc=pdf.output();
 for(const v of items)assert.ok(containsText(pdf,doc,`${v.weight}%`));
});
test('Comparing sheet uses base colors, booklet percentages and plain Notes',()=>{
 assert.equal(valueColor('16/7-'),'#00D4FF');
 assert.equal(valueColor('2+'),'#FF7A00');
 assert.equal(valueColor('10/1'),'#FF1E27');
 const rows=comparingGrid([p,p]);
 assert.deepEqual(rows.flat().filter(c=>c.kind==='section').map(c=>c.text),['Life Core','Notes','Six Indicators']);
 assert.ok(rows[1][2].text.includes(`${composition(p)[0].weight}%`));
 assert.ok(rows.flat().filter(c=>c.kind==='note').every(c=>!c.color));
});
test('Duplicates and badge counts use distinct participants, including across PDF batches',()=>{
 const first={...p,core:[16,7,7,7],basic:[7,7,7,7],missing:[],indicators:p.indicators.map(v=>({...v,number:0}))};
 const other={...first,core:[1,1,1,1],basic:[1,1,1,1]};
 const people=[first,other,other,other,{...other,core:[7,1,1,1],basic:[7,1,1,1]}];
 const analysis=sharedNumbers(people);
 assert.deepEqual(sharedNumbers([first,other]).matches,[]);
 assert.equal(new Map(analysis.matches).get(7),5);
 const cells=comparingGrid([first],analysis).flat().filter(c=>c.kind==='value');
 assert.deepEqual(cells.map(c=>c.matched),[true,false,false,false]);
 assert.equal(composition(first)[0].color,cells[0].color);
});
test('Essence transits start at birth and repeat independently per name part',()=>{
 const person={dob:'2000-01-01',nameParts:['AB','','C']};
 assert.deepEqual([1999,2000,2001,2002,2003].map(year=>essenceYear({...person,year})),[null,4,5,5,4]);
});
