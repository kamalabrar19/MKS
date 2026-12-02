import React,{useState} from 'react';
import LifeCoreChart from './LifeCoreChart.jsx';
import {characterRows,compare,cycleRows,essenceNote,lessonNote,modes} from './report-data.js';
import ComparingTable from './ComparingTable.jsx';
import {base,coreLabels,display,harmony} from './numerology.js';
import {meanings} from './content.js';

function Group({people}) {
  const [indices,setIndices]=useState([0,1]);
  const [a,b]=indices.map(i=>people[i]);
  return <>
    {people.length===2&&<>
      <h2>Life Core pasangan</h2>
      <div className="couple-charts">{people.map((person,i)=><section key={i}>
        <h3>{person.name}</h3><LifeCoreChart person={person}/>
      </section>)}</div>
    </>}
    <h2>Perbandingan anggota</h2>
    <ComparingTable people={people}/><p>{lessonNote}</p>
    <details><summary>Bandingkan harmoni dua anggota</summary>
      {indices.map((index,k)=><label key={k}>Anggota {k+1}<select value={index} onChange={e=>setIndices(indices.map((v,i)=>i===k?+e.target.value:v))}>
        {people.map((p,i)=><option key={i} value={i} disabled={indices[1-k]===i}>{i+1}. {p.name}</option>)}
      </select></label>)}
      {compare(a,b).map(row=><p key={row.label}>{row.label}: {display(row.a)} / {display(row.b)} · {row.score===null?'Tidak tersedia':`${row.score}%`}</p>)}
      <p>Rasio adalah hubungan antartema dalam booklet, bukan peluang keberhasilan hubungan.</p>
      <h3>Dukungan antarposisi</h3>
      {[a,b].map((person,k)=>{
        const other=k===0?b:a;
        const aligned=person.indicators.filter(v=>!v.positive&&v.number&&other.basic.includes(base(v.number)));
        const shared=person.basic.flatMap((n,i)=>other.basic.flatMap((v,j)=>n&&n===v&&i!==j?[`${coreLabels[i]} dan ${coreLabels[j]} (${n})`]:[]));
        return <div key={k}><strong>{person.name}</strong>
          <p>Rumpun yang sama pada posisi berbeda: {shared.join(', ')||'tidak ada'}.</p>
          <p>Indikator yang dilengkapi Life Core anggota lain: {aligned.map(v=>`${v.label} ${display(v.number)}`).join(', ')||'tidak ada'}.</p>
        </div>;
      })}
      <details><summary>Matriks harmoni</summary><div className="table-wrap"><table><thead><tr><th>Angka</th>{harmony.map((_,i)=><th key={i}>{i+1}</th>)}</tr></thead><tbody>{harmony.map((row,i)=><tr key={i}><th>{i+1}</th>{row.map((n,j)=><td key={j} title={`Angka ${i+1} dan ${j+1}`}>{n}%</td>)}</tr>)}</tbody></table></div></details>
    </details>
  </>;
}
export default function Reading({record,stream,retry}) {
  const [pdfError,setPdfError]=useState('');
  const [exporting,setExporting]=useState(false);
  const p=record.people[0],group=record.mode==='group';
  async function download() {
    setExporting(true);setPdfError('');
    try {const {downloadReport}=await import('./download-report.js');await downloadReport(record);}
    catch{setPdfError('PDF belum berhasil dibuat. Coba unduh kembali.');}
    finally{setExporting(false);}
  }
  return <article className="panel report">
    <div className="report-head"><div><small>{modes[record.mode]}</small><h2>{group?`${record.people.length} anggota`:p.name}</h2>
      {!group&&<p>{record.mode==='company'?'Tanggal berdiri':'Tanggal lahir'}: {p.dob}</p>}</div>
      <button className="secondary" onClick={download} disabled={exporting}>{exporting?'Membuat PDF…':'Unduh PDF'}</button></div>
    {pdfError&&<p role="alert">{pdfError}</p>}
    {group?<Group people={record.people}/>:<>
      <h2>Life Core</h2><LifeCoreChart person={p}/>
      <ComparingTable people={record.people}/><p>{lessonNote}</p>
    </>}
    <h2>{group?'Ringkasan dinamika tim':'Summary dalam diri kamu'}</h2>
    {!group&&<dl className="character">{characterRows(p).map(([title,text])=><React.Fragment key={title}><dt>{title}</dt><dd>{text}</dd></React.Fragment>)}</dl>}
    <h3>Ringkasan keseluruhan</h3><p className="narrative">{stream?.text||record.summary||record.fallback}</p>
    {stream?.loading&&<small role="status">Menulis ringkasan…</small>}
    {stream?.error&&<p role="alert">{stream.error}</p>}
    {!stream?.loading&&<button className="secondary" onClick={retry}>{record.summary?'Buat ulang ringkasan':'Minta ringkasan AI'}</button>}
    {record.addon&&<><h2>Add-on · Siklus waktu</h2>{record.people.map((person,i)=><section key={i}><h3>{person.name}</h3>
      <div className="table-wrap"><table><thead><tr><th>Periode</th><th>Tahun / usia</th><th>Angka</th></tr></thead>
      <tbody>{cycleRows(person).map(([label,when,n])=><tr key={label}><th>{label}</th><td>{when}</td><td>{n}</td></tr>)}</tbody></table></div>
    </section>)}<p>{essenceNote}</p></>}
    {!group&&<details><summary>Konversi nama dan bidang eksplorasi</summary>
      {p.letters.map((w,i)=><p key={i}>{w.word}: {w.values.join(' + ')}</p>)}
      {p.core.slice(0,3).map((n,i)=>n>0&&<p key={i}>{coreLabels[i]}: {meanings[base(n)].jobs.join(', ')}</p>)}
    </details>}
  </article>;
}
