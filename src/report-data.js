import {base, compare, coreLabels, display, finish, karmics, letterValue, masters, profile, sum, weights, words} from './numerology.js';
import {meanings} from './content.js';
import {summaryPayload} from './ai-data.js';
import {colors,ink} from './number-colors.js';

export const modes = {personal:'Personal Only', group:'Couple / Group / Team', company:'Company (Perusahaan)'};
export const ratioNote = 'Luas irisan menunjukkan bobot tetap tiap komponen. Angka dan warna mengikuti hasil perhitungan masing-masing.';
export function composition(p) {
  return p.core.map((n,i) => ({label:coreLabels[i],value:n?`Angka ${display(n)}`:'Tidak tersedia',weight:weights[i],color:colors[p.basic[i]],ink:n?ink(p.basic[i]):'#20382f'}));
}

export const coreFields = coreLabels.map((label,i) => [`A${i+1} ${label}`,p => [p.core[i]].filter(Boolean)]);
export const notes = [
  ['Angka Dominan',p => p.distribution.filter(d => d.weight===p.distribution[0].weight).map(d => d.number)],
  ['Angka Pendukung',p => p.distribution.filter(d => d.weight && d.weight<p.distribution[0].weight).map(d => d.number)],
  ['Master Number',p => [...new Set(p.core.filter(n => masters.includes(n)))]],
  ['Karmic Number',p => [...new Set(p.core.filter(n => karmics.includes(n)))]]
];
export const strong = ['Strong Number',p => [...p.distribution.filter(d => d.count>1).map(d => d.number),...p.specialStrong]];
export const indicators = [
  ...['Personality','Attitude','Growth','Maturity'].map((label,i) => [`B${i+1} ${label}`,p => [p.indicators[i].number].filter(Boolean)]),
  ['B5 Karmic Lesson +',p => p.missing.filter(v => v.moderate).map(v => v.number)],
  ['B6 Karmic Lesson -',p => p.missing.filter(v => !v.moderate).map(v => v.number)]
];
export const comparisonFields = [...coreFields,...notes,strong,...indicators];
export const lessonNote = 'Karmic Lesson: nilai huruf yang tidak ada dalam nama. (+) rumpunnya muncul di Life Core; (-) rumpunnya tidak muncul.';
export const essenceNote = 'Essence Year memakai metode transit huruf, dihitung pada ulang tahun di tahun analisis. Setiap huruf aktif selama nilai Pythagorasnya; tiap bagian nama berulang sendiri. Metode tambahan ini belum diverifikasi terhadap booklet.';
export function essenceYear(p) {
  const age = p.year - Number(p.dob.slice(0,4));
  if (age < 0) return null;
  const active = p.nameParts.map(part => [...words(part).join('')].map(letterValue)).filter(values=>values.length).map(values => {
    let offset = age % sum(values);
    return values.find(value => {if(offset<value)return true; offset-=value; return false;});
  });
  return finish(sum(active));
}
export function cycleRows(p) {
  const essence = essenceYear(p);
  const rows = [['Personal Year',p.year,p.personalYear],['Essence Year',p.year,essence===null?'Sebelum kelahiran / pendirian':display(essence)]];
  ['Dini','Kedewasaan','Pemulihan'].forEach((name,i) => rows.push([`Siklus ${name}`,['0–'+p.end,`${p.end+1}–${p.end+28}`,`${p.end+29}+`][i],p.cycles[i]]));
  p.pinnacles.forEach((n,i) => rows.push([`Pinnacle · Fase ${i+1}`,`${p.end+1+i*9}–${p.end+9+i*9}`,n]));
  p.challenges.forEach((n,i) => rows.push([`Challenge · Fase ${i+1}`,i===3?`${p.end+27}+`:`${p.end+i*9}–${p.end+8+i*9}`,n]));
  return rows;
}
export function characterRows(p) {
  const values = new Set(comparisonFields.flatMap(([,get]) => get(p)));
  const specialThemes = {11:'komunikasi',22:'membangun dan merencanakan',33:'mengajar dan merawat',19:'ego dan kemandirian',13:'keteraturan',14:'pengendalian impuls',16:'pembawaan diri dan hubungan'};
  return [...values].sort((a,b)=>a-b).map(n => {
    const meaning=meanings[base(n)];
    const text=p.specialStrong.includes(n)?`Angka khusus ${display(n)} berulang pada Life Core. Pembacaannya memakai Strong Number, dengan tema dasar ${meaning.words.toLowerCase()}.`:
      specialThemes[n]?`Tema khusus ${display(n)} adalah ${specialThemes[n]}. ${meaning.text}`:meaning.text;
    return [`Angka ${display(n)} · ${meaning.title}`,text];
  });
}
export function createReading(mode,entries,addon,year) {
  const people = entries.map(({parts,date},i) => {
    const nameParts = parts.map(v => v.trim().replace(/\s+/g,' '));
    try {
      const p = profile(nameParts.filter(Boolean).join(' '),date,year);
      return {...p,nameParts};
    } catch(e) {throw Error(mode==='group'?`Orang ${i+1}: ${e.message}`:e.message);}
  });
  const first=people[0];
  const roles=coreLabels.map((label,i) => {
    const values=[...new Set(people.map(p=>p.basic[i]).filter(Boolean))];
    return values.length ? `${label}: ${values.map(n=>meanings[n].words.split(' · ')[0].toLowerCase()).join(', ')}` : '';
  }).filter(Boolean);
  const fallback=mode==='group'
    ? `Dalam kelompok ini tampak tema ${roles.join('; ')}. ${new Set(people.map(p=>p.basic[0])).size===1?'Life Path yang sama memberi titik awal untuk membahas tujuan bersama.':'Perbedaan Life Path dapat menjadi bahan percakapan tentang pembagian peran.'}`
    : `${first.name} memiliki tema ${roles.join('; ')}. Tema dominan ${notes[0][1](first).map(n=>meanings[n].title).join(' dan ')} dapat menjadi titik awal refleksi.`;
  return {id:crypto.randomUUID(),created:new Date().toISOString(),mode,people,addon,year,fallback,summary:''};
}
export function readingPayload(r) {
  if(r.mode!=='group')return {mode:r.mode,addon:r.addon,profile:summaryPayload(r.people[0])};
  const columns=comparisonFields.map(([,get])=>{
    const counts={};
    for(const p of r.people)for(const n of get(p))counts[n]=(counts[n]||0)+1;
    return counts;
  });
  return {mode:'group',size:r.people.length,columns};
}
export {compare};
