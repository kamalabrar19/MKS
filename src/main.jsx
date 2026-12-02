import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createReading,modes,readingPayload} from './report-data.js';
import {summaryJob} from './ai-stream.js';
import {deleteReading,historyList,saveReading,saveSummary} from './client-history.js';
import {todayISO} from './numerology.js';
import Reading from './Reading.jsx';
import './style.css';
import './workspace.css';

const entry=()=>({id:crypto.randomUUID(),parts:['','',''],date:''});
const initialDraft=mode=>({entries:mode==='group'?[entry(),entry()]:[entry()],addon:false,year:new Date().getFullYear()});

function AnalysisForm({mode,draft,setDraft,submit}) {
  const company=mode==='company',group=mode==='group';
  function change(index,patch) {
    setDraft({...draft,entries:draft.entries.map((e,i)=>index===i?{...e,...patch}:e)});
  }
  return <form className="person-form input-panel" onSubmit={e=>{e.preventDefault();submit();}}>
    <h2>{company?'Data sesuai akta':group?'Anggota kelompok':'Data kelahiran'}</h2>
    {draft.entries.map((e,i)=><fieldset key={e.id} className="name-fields">
      <legend>{group?`Orang ${i+1}`:company?'Identitas perusahaan':'Identitas pribadi'}</legend>
      {['Nama Depan','Nama Tengah','Nama Belakang'].map((name,j)=><label key={name}>{name}{company?' Perusahaan':''}
        {j>0&&<small>Opsional</small>}
        <input required={!j} maxLength={60} value={e.parts[j]} onChange={ev=>change(i,{parts:e.parts.map((v,k)=>j===k?ev.target.value:v)})}/>
      </label>)}
      <label>{company?'Tanggal Berdiri Perusahaan':'Tanggal Lahir'}<input type="date" required min="1000-01-01" max={todayISO()} value={e.date} onChange={ev=>change(i,{date:ev.target.value})}/></label>
      {group&&draft.entries.length>2&&<button type="button" className="secondary" onClick={()=>setDraft({...draft,entries:draft.entries.filter(v=>v.id!==e.id)})}>Hapus Orang {i+1}</button>}
    </fieldset>)}
    {group&&<button type="button" className="secondary" onClick={()=>setDraft({...draft,entries:[...draft.entries,entry()]})}>Tambah orang</button>}
    <label className="toggle"><input type="checkbox" checked={draft.addon} onChange={e=>setDraft({...draft,addon:e.target.checked})}/>Sertakan add-on siklus waktu</label>
    {draft.addon&&<label>Tahun analisis<input type="number" min="1000" max="9999" required value={draft.year} onChange={e=>setDraft({...draft,year:e.target.value})}/></label>}
    <button className="primary">Analisis {group?'kelompok':company?'perusahaan':'profil'}</button>
    {!group&&!company&&<button type="button" className="secondary" onClick={()=>setDraft({...draft,entries:[{...entry(),parts:['Adam','Leo','Jayo'],date:'2001-02-01'}]})}>Isi dengan data contoh</button>}
    <small>Input dan hasil disimpan di riwayat browser ini.</small>
  </form>;
}

function ArchiveRow({record,open,remove}) {
  const [busy,setBusy]=useState(''),[error,setError]=useState('');
  const names=record.people.map(p=>p.name).join(' / ');
  const created=new Date(record.created).toLocaleString('id-ID');
  async function act(action) {
    if(action==='delete'&&!window.confirm(`Hapus permanen laporan ${names} (${created}) dari arsip perangkat ini?`))return;
    setBusy(action);setError('');
    try {
      if(action==='delete')await remove(record);
      else {
        const {downloadReport}=await import('./download-report.js');
        await downloadReport(record);
      }
    }catch{
      setError(action==='delete'?'Laporan gagal dihapus. Coba lagi.':'PDF gagal diunduh. Coba lagi.');
    }finally{setBusy('');}
  }
  return <article className="archive-row" aria-label={names}>
    <button className="history-item" onClick={()=>open(record)} disabled={!!busy}>
      <strong>{names}</strong><span>{modes[record.mode]} · {created}</span>
    </button>
    <div className="archive-actions">
      <button className="secondary" disabled={!!busy} onClick={()=>act('download')}>{busy==='download'?'Menyiapkan PDF…':'Unduh PDF'}</button>
      <button className="secondary archive-delete" disabled={!!busy} onClick={()=>act('delete')}>{busy==='delete'?'Menghapus…':'Hapus'}</button>
    </div>
    {error&&<p role="alert">{error}</p>}
  </article>;
}

function History({open,remove,revision}) {
  const [items,setItems]=useState(null),[error,setError]=useState('');
  useEffect(()=>{
    let live=true;
    historyList().then(rows=>{if(live)setItems(rows)}).catch(()=>{if(live)setError('Riwayat tidak dapat dibuka pada browser ini.')});
    return ()=>{live=false};
  },[revision]);
  return <section className="panel history"><h2>Riwayat klien</h2>
    {error?<p role="alert">{error}</p>:items===null?<p>Memuat riwayat…</p>:!items.length?<p>Belum ada laporan. Jalankan analisis untuk menyimpan laporan pertama.</p>:
    items.map(r=><ArchiveRow key={r.id} record={r} open={open} remove={remove}/>)}</section>;
}

function App() {
  const [mode,setMode]=useState('personal'),[page,setPage]=useState('analysis');
  const [drafts,setDrafts]=useState(()=>Object.fromEntries(Object.keys(modes).map(k=>[k,initialDraft(k)])));
  const [records,setRecords]=useState({}),[streams,setStreams]=useState({});
  const [error,setError]=useState(''),[storageError,setStorageError]=useState(''),[revision,setRevision]=useState(0);
  const draft=drafts[mode],record=records[mode];
  function persist(write) {
    write.then(()=>setRevision(v=>v+1)).catch(()=>setStorageError('Laporan belum tersimpan di riwayat. Unduh PDF untuk menyimpan salinan.'));
  }
  function generate(r,retry=false) {
    const job=summaryJob(readingPayload(r),retry);
    function update(state) {
      const partial=state.result?.partial;
      setStreams(old=>({...old,[r.id]:partial?{...state,error:'Ringkasan terpotong. Minta ulang untuk melengkapi laporan.'}:state}));
      if(!state.loading&&state.result&&!partial&&!state.error){
        const saved={...r,summary:state.result.text};
        persist(saveSummary(r.id,saved.summary));
        setRecords(old=>old[r.mode]?.id===r.id?{...old,[r.mode]:saved}:old);
      }
    }
    // Cached jobs notify immediately; release each listener once the stream ends.
    let unsubscribe;
    unsubscribe=job.subscribe(state=>{update(state);if(!state.loading)unsubscribe?.();});
    if(!job.state.loading)unsubscribe();
  }
  function analyze() {
    try {
      const r=createReading(mode,draft.entries,draft.addon,draft.addon?+draft.year:new Date().getFullYear());
      setRecords(old=>({...old,[mode]:r}));setError('');setStorageError('');
      persist(saveReading(r));generate(r);
      requestAnimationFrame(()=>document.getElementById('reading')?.focus());
    }catch(e){setError(e.message);}
  }
  async function remove(r) {
    await deleteReading(r.id);
    setRecords(old=>old[r.mode]?.id===r.id?{...old,[r.mode]:null}:old);
    setRevision(v=>v+1);
  }
  function reopen(r) {
    setMode(r.mode);setPage('analysis');setError('');
    setDrafts(old=>({...old,[r.mode]:{addon:r.addon,year:r.year,entries:r.people.map(p=>({...entry(),parts:p.nameParts,date:p.dob}))}}));
    setRecords(old=>({...old,[r.mode]:r}));
  }
  return <>
    <header><a href="#workspace" className="brand" onClick={()=>setPage('analysis')}>Numerology Pythagoras MKS</a>
      <button className="secondary" onClick={()=>setPage(page==='analysis'?'history':'analysis')}>{page==='analysis'?'Riwayat klien':'Kembali ke analisis'}</button></header>
    <main id="workspace" className="workspace">
      <div className="reading-intro"><h1>{page==='history'?'Arsip pembacaan':'Numerology Pythagoras'}</h1>
        <p>{page==='history'?'Buka kembali input, hasil, dan ringkasan yang tersimpan di perangkat ini.':'Proudly produced and owned by MKS Productions.'}</p></div>
      {storageError&&<p role="alert">{storageError}</p>}
      {page==='history'?<History open={reopen} remove={remove} revision={revision}/>:<>
        <nav aria-label="Mode analisis">{Object.entries(modes).map(([k,label])=><button key={k} className={mode===k?'active':''} aria-pressed={mode===k} onClick={()=>{setMode(k);setError('')}}>{label}</button>)}</nav>
        <div className="workspace-grid mode-content" key={mode}><aside>
          <AnalysisForm mode={mode} draft={draft} setDraft={v=>setDrafts(old=>({...old,[mode]:v}))} submit={analyze}/>
          {error&&<p className="error" role="alert">{error}</p>}
          {record&&<button className="text-btn" onClick={()=>{setRecords(old=>({...old,[mode]:null}));setError('');}}>Tutup hasil</button>}
        </aside><div id="reading" className="results" tabIndex={-1}>{record?
          <Reading key={record.id} record={record} stream={streams[record.id]} retry={()=>generate(record,true)}/>:
          <section className="reading-preview"><h2>{mode==='group'?'Perbandingan anggota':'Hasil pembacaan'}</h2>
            <p>{mode==='group'?'Isi data minimal dua orang untuk membandingkan Life Core, indikator, dan tema kelompok.':'Lengkapi nama dan tanggal untuk melihat Life Core, enam indikator, dan ringkasannya.'}</p></section>}</div></div>
      </>}
      <details className="method"><summary>Tentang metode</summary><p>Sumber: Workshop Numerology Pythagoras, Rudy Gunawan. Life Core: halaman 6–12; Strong Number: 27–29; harmoni: 31; indikator: 38–63; Personal Year: 67; siklus: 75–76; Pinnacle: 80–81; Challenge: 86–87; pasangan: 93–94. Master dan Karmic mengikuti aturan reduksi booklet. Nama tanpa vokal tidak memiliki angka Motivation.</p></details>
    </main>
    <footer><span>Numerology Pythagoras MKS</span><span>Bacaan simbolik untuk refleksi, bukan prediksi.</span></footer>
  </>;
}
createRoot(document.getElementById('root')).render(<App/>);
