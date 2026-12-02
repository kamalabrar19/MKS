import React,{useState} from 'react';
import {composition,ratioNote} from './report-data.js';
import {meanings} from './content.js';

export default function LifeCoreChart({person}) {
  const items=composition(person);
  const [selected,setSelected]=useState(null),[hover,setHover]=useState(null);
  const active=hover??selected;
  const detail=items[active];
  function choose(i){setSelected(current=>current===i?null:i);setHover(null);}
  let start=-Math.PI/2;
  return <figure className="pie" onKeyDown={e=>{if(e.key==='Escape'){setSelected(null);setHover(null)}}}>
    <svg viewBox="-115 -115 230 230" role="group" aria-label="Proporsi empat komponen Life Core">
      {items.map((v,i)=>{
        const end=start+v.weight*Math.PI/50, mid=(start+end)/2;
        const path=`M0 0 L${100*Math.cos(start)} ${100*Math.sin(start)} A100 100 0 ${v.weight>50?1:0} 1 ${100*Math.cos(end)} ${100*Math.sin(end)} Z`;
        start=end;
        const offset=active===i?11:0;
        return <g key={v.label} role="button" tabIndex={0} aria-label={`${v.label}, ${v.value}, ${v.weight}%`}
          aria-pressed={selected===i} onClick={()=>choose(i)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(i)}}}
          onPointerEnter={e=>{if(e.pointerType==='mouse')setHover(i)}} onPointerLeave={()=>setHover(null)}>
          <path d={path} fill="transparent"/>
          <g className="pie-slice" opacity={active===null||active===i?1:.55} style={{transform:`translate(${offset*Math.cos(mid)}px,${offset*Math.sin(mid)}px)`}}>
          <path d={path} fill={v.color} stroke="white" strokeWidth="1"/>
          <text x={76*Math.cos(mid)} y={76*Math.sin(mid)} textAnchor="middle" dominantBaseline="central"
            fontSize={v.weight<4?6:10} fill={v.ink}>{v.weight}%</text>
          </g>
         </g>;
      })}
    </svg>
    <div>{items.map((v,i)=><button type="button" key={v.label} aria-pressed={selected===i}
      onPointerEnter={e=>{if(e.pointerType==='mouse')setHover(i)}} onPointerLeave={()=>setHover(null)}
      onClick={()=>choose(i)}>
      <i style={{backgroundColor:v.color}}/>{v.label} · {v.value} <b>{v.weight}%</b>
    </button>)}</div>
    <figcaption aria-live="polite">{active===null?ratioNote:<>
      <strong>{detail.label} · {detail.value} · {detail.weight}%</strong><br/>
      {person.basic[active]?meanings[person.basic[active]].text:'Nama ini tidak memiliki vokal. Bobot Motivation tetap 20%.'}
    </>}</figcaption>
  </figure>;
}
