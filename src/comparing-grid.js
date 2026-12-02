import {composition,coreFields,indicators,notes,strong} from './report-data.js';
import {base,display} from './numerology.js';
import {colors} from './number-colors.js';

export function valueColor(text) {
  const match=String(text).trim().match(/^(?:\d+\/)?([1-9])[+-]?$/);
  return match?colors[Number(match[1])]:null;
}
export function sharedNumbers(people) {
  const totals=new Map(),participants=new Map(),duplicates=new Map();
  for(const [field,get] of [...coreFields,...indicators]){
    const row=new Map();
    people.forEach((p,i)=>{
      const numbers=get(p).map(base);
      for(const n of new Set(numbers))row.set(n,(row.get(n)||0)+1);
      for(const n of numbers){
        totals.set(n,(totals.get(n)||0)+1);
        if(!participants.has(n))participants.set(n,new Set());
        participants.get(n).add(i);
      }
    });
    duplicates.set(field,new Set([...row].filter(([,count])=>count>=2).map(([n])=>n)));
  }
  const matches=[...totals].filter(([n])=>participants.get(n).size>=2).sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
  return {duplicates,matches};
}
export function matchSummary(matches) {
  return matches.length?matches.map(([n,count])=>`Angka ${n} (${count}×)`).join(', '):'Belum ada angka bersama.';
}

// Share spans, formatted values and colors between the browser and PDF grid.
export function comparingGrid(people,analysis=sharedNumbers(people)) {
  const rows=[],shares=people.map(composition),width=people.length+2;
  function section(text,indented=false) {
    const cells=indented?[{kind:'gutter',text:''}]:[];
    cells.push({kind:'section',text,colSpan:indented?width-1:width});
    rows.push(cells);
  }
  function parameters(fields,isCore) {
    fields.forEach(([field,get],index)=>{
      const [code,...words]=field.split(' ');
      const columns=people.map((p,i)=>{
        const values=get(p);
        if(!values.length)return [{kind:'empty',text:isCore?`- (${shares[i][index].weight}%)`:'-'}];
        return values.map(n=>{
          const suffix=isCore?'':index<4?(p.indicators[index].positive?'+':'-'):index===4?'+':'-';
          const number=display(n)+suffix;
          const root=base(n);
          return {kind:'value',root,matched:analysis.duplicates.get(field).has(root),text:isCore?`${number} (${shares[i][index].weight}%)`:number,color:valueColor(number)};
        });
      });
      const height=Math.max(...columns.map(c=>c.length));
      const lines=Array.from({length:height},()=>[]);
      lines[0].push({kind:'code',text:code,rowSpan:height},{kind:'label',text:words.join(' '),rowSpan:height});
      for(const values of columns)values.forEach((cell,i)=>{
        const start=Math.floor(i*height/values.length);
        lines[start].push({...cell,rowSpan:Math.floor((i+1)*height/values.length)-start});
      });
      rows.push(...lines);
    });
  }
  section('Life Core');parameters(coreFields,true);
  rows.push([{kind:'space',text:'',colSpan:width}]);
  section('Notes',true);
  for(const [label,get] of [...notes,strong])rows.push([
    {kind:'gutter',text:''},{kind:'label',text:label},
    ...people.map(p=>({kind:'note',values:get(p),text:get(p).map(display).join(', ')||'-'}))
  ]);
  rows.push([{kind:'space',text:'',colSpan:width}]);
  section('Six Indicators');parameters(indicators,false);
  return rows;
}
