import React,{useMemo,useState} from 'react';
import {comparingGrid,sharedNumbers,matchSummary} from './comparing-grid.js';
import {ink} from './number-colors.js';
import {base,display} from './numerology.js';

export default function ComparingTable({people}) {
  const {analysis,rows}=useMemo(()=>{
    const analysis=sharedNumbers(people);
    return {analysis,rows:comparingGrid(people,analysis)};
  },[people]);
  const [preview,setPreview]=useState(null),[pinned,setPinned]=useState(null);
  const group=people.length>1;
  const active=preview??pinned;
  function clear(){setPreview(null);setPinned(null);}
  function filterButton(root,text,matched=false) {
    return <button type="button" className="energy-filter" aria-pressed={pinned===root}
      aria-label={`${text}. Sorot angka ${root}${matched?', sama dengan peserta lain pada baris ini':''}`}
      onPointerEnter={e=>{if(e.pointerType==='mouse')setPreview(root)}} onPointerLeave={()=>setPreview(null)}
      onFocus={()=>setPreview(root)} onBlur={()=>setPreview(null)}
      onClick={()=>{setPinned(pinned===root?null:root);setPreview(null)}}>{text}</button>;
  }
  return <div onKeyDown={e=>{if(e.key==='Escape')clear()}}>
    {group&&<aside className="match-bar"><strong>Energi Dominan Bersama</strong><span>{matchSummary(analysis.matches)}</span>
      <small>Jumlah kemunculan di Life Core dan Six Indicators dari minimal dua peserta. ★ menandai angka sama pada baris yang sama.</small>
      {pinned!==null&&<button type="button" className="secondary" onClick={clear}>Hapus sorotan angka {pinned}</button>}
    </aside>}
    <div className="sheet-scroll" role="region" aria-label={group?'Tabel perbandingan anggota':'Tabel hasil pembacaan'} tabIndex={0}>
    <table className="sheet" style={{minWidth:`calc(var(--label-width) + ${people.length*116}px)`}}>
      <colgroup><col className="code-col"/><col className="name-col"/>{people.map((_,i)=><col key={i}/>)}</colgroup>
      <thead><tr><th colSpan={2} scope="col">Parameter</th>
        {people.map((p,i)=><th key={i} scope="col">{group&&<>Orang {i+1}<br/></>}{p.name}</th>)}</tr></thead>
      <tbody>{rows.map((row,i)=><tr key={i}>{row.map((cell,j)=>{
        const heading=['label','section'].includes(cell.kind);
        const Tag=heading?'th':'td';
        const dimmed=active!==null&&cell.kind==='value'&&active!==cell.root;
        return <Tag key={j} className={`sheet-${cell.kind}${cell.matched?' sheet-twin':''}${dimmed?' energy-dim':''}`} colSpan={cell.colSpan} rowSpan={cell.rowSpan}
          scope={cell.kind==='label'?'row':undefined} style={cell.color?{backgroundColor:cell.color,color:ink(cell.root)}:undefined}>
          {cell.kind==='value'?filterButton(cell.root,cell.text,cell.matched):cell.values?.length?cell.values.map((n,k)=>
            <React.Fragment key={n}>{k>0?', ':''}<span className={active!==null&&active!==base(n)?'energy-dim':''}>{filterButton(base(n),display(n))}</span></React.Fragment>
          ):cell.text}
          {cell.matched&&<span className="twin-star" aria-hidden="true">★</span>}
        </Tag>;
      })}</tr>)}</tbody>
    </table>
  </div></div>;
}
