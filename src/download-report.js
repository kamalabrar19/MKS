import {jsPDF} from 'jspdf';
import {autoTable} from 'jspdf-autotable';
import {characterRows, composition, cycleRows, essenceNote, lessonNote, modes, ratioNote} from './report-data.js';
import {comparingGrid,sharedNumbers,matchSummary} from './comparing-grid.js';
import {ink} from './number-colors.js';
import {loadFonts,registerFonts} from './pdf-fonts.js';

export function buildPDF(r,fonts) {
  const pdf=new jsPDF({orientation:r.mode==='group'?'landscape':'portrait',putOnlyUsedFonts:true});
  registerFonts(pdf,fonts);
  const width=pdf.internal.pageSize.getWidth(), height=pdf.internal.pageSize.getHeight();
  const couple=r.mode==='group'&&r.people.length===2;
  let y=21;
  function newPage() {
    pdf.addPage();y=21;
  }
  function room(space) {
    if(y+space>height-18)newPage();
  }
  function paragraph(text,size=11) {
    pdf.setFont('Poppins',size>=18?'bold':size>=12?'semibold':'normal');
    pdf.setTextColor('#20382f');pdf.setFontSize(size);
    for(const line of pdf.splitTextToSize(String(text),width-32)){
      room(7);pdf.text(line,16,y);y+=size*.48;
    }
    y+=3;
  }
  function table(head,body,{styles,...options}={}) {
    room(24);
    autoTable(pdf,{startY:y,margin:{left:16,right:16,top:18,bottom:18},head:[head],body,styles:{font:'Poppins',fontSize:9,cellPadding:2.5,lineColor:'#d6dfda',lineWidth:.18,...styles},
      headStyles:{fillColor:'#23594b'},rowPageBreak:'avoid',...options});
    y=pdf.lastAutoTable.finalY+6;
  }
  function comparingTable() {
    const analysis=sharedNumbers(r.people);
    if(r.people.length>1){
      paragraph('Energi Dominan Bersama',12);paragraph(matchSummary(analysis.matches),10);
      paragraph('Bintang menandai angka dasar yang sama pada baris yang sama.',9);
    }
    const labelWidth=44,codeWidth=9;
    const kinds={
      code:{textColor:'#1E3A8A',fontStyle:'bold'},label:{},
      note:{halign:'center',fontStyle:'bold'},empty:{halign:'center',fontStyle:'bold'},
      value:{halign:'center',fontStyle:'bold',textColor:'#FFFFFF'},
      section:{fillColor:'#E5E7EB',textColor:'#991B1B',fontStyle:'bold'},
      gutter:{},space:{cellPadding:0,minCellHeight:4.23,fontSize:1}
    };
    for(let offset=0;offset<r.people.length;offset+=4){
      const batch=r.people.slice(offset,offset+4);
      if(offset)newPage();
      const columnStyles={0:{cellWidth:codeWidth},1:{cellWidth:labelWidth-codeWidth}};
      batch.forEach((_,i)=>{columnStyles[i+2]={cellWidth:(width-32-labelWidth)/batch.length}});
      const sections=[];
      for(const row of comparingGrid(batch,analysis)){
        const heading=row.find(cell=>cell.kind==='section');
        if(heading)sections.push({title:heading.text,body:[]});
        else if(row[0].kind!=='space')sections.at(-1).body.push(row.map(cell=>({
          content:cell.text,colSpan:cell.colSpan||1,rowSpan:cell.rowSpan||1,
          matched:cell.matched,styles:{...kinds[cell.kind],...(cell.color?{fillColor:cell.color,textColor:ink(cell.root)}:{})}
        })));
      }
      for(const {title,body} of sections)table([
        {content:title,colSpan:2,styles:{halign:'left'}},...batch.map((p,i)=>r.people.length>1?`Orang ${offset+i+1}\n${p.name}`:p.name)
      ],body,{
        theme:'plain',columnStyles,pageBreak:'avoid',
        styles:{textColor:'#21352d',fillColor:'#FFFFFF',cellPadding:{top:.9,bottom:.9,left:1.6,right:1.6},valign:'middle'},
        headStyles:{fillColor:'#e5eee9',textColor:'#234d40',fontStyle:'bold',halign:'center'},
        didDrawCell:({cell})=>{
          if(!cell.raw.matched)return;
          pdf.saveGraphicsState();
          pdf.setDrawColor('#FFFFFF');pdf.setLineWidth(.6);
          pdf.rect(cell.x+.5,cell.y+.5,cell.width-1,cell.height-1);
          const cx=cell.x+cell.width-2.5,cy=cell.y+2.4;
          const star=Array.from({length:10},(_,i)=>{
            const angle=i*Math.PI/5-Math.PI/2,r=i%2?.6:1.45;
            return {op:i?'l':'m',c:[cx+r*Math.cos(angle),cy+r*Math.sin(angle)]};
          });
          pdf.setFillColor('#FFFFFF');pdf.path([...star,{op:'h',c:[]}]).fill();pdf.restoreGraphicsState();
        }
      });
    }
  }
  function drawChart(p,cx,cy,radius,legendX,legendY,legendStep) {
    pdf.setFont('Poppins','medium');
    let angle=-Math.PI/2;
    const labels=[];
    composition(p).forEach((v,i)=>{
      const sweep=v.weight*Math.PI/50;
      if(sweep){
        const points=[{op:'m',c:[cx,cy]}],steps=Math.ceil(sweep*36);
        for(let j=0;j<=steps;j++){
          const a=angle+sweep*j/steps;
          points.push({op:'l',c:[cx+radius*Math.cos(a),cy+radius*Math.sin(a)]});
        }
        pdf.setFillColor(v.color);pdf.setDrawColor('#ffffff');pdf.setLineWidth(.4);
        pdf.path([...points,{op:'h',c:[]}]).fillStroke();
        labels.push([`${v.weight}%`,cx+radius*.76*Math.cos(angle+sweep/2),cy+radius*.76*Math.sin(angle+sweep/2)+1,v.weight,v.ink]);
      }
      const baseline=legendY+i*legendStep;
      pdf.setFillColor(v.color);pdf.rect(legendX,baseline-3,3,3,'F');
      pdf.setFontSize(10);pdf.setTextColor('#111827');
      pdf.text(`${v.label} - ${v.value} (${v.weight}%)`,legendX+5,baseline);
      angle+=sweep;
    });
    pdf.setFont('Poppins','bold');
    for(const [label,x,py,weight,color] of labels){pdf.setTextColor(color);pdf.setFontSize(weight<4?6:9);pdf.text(label,x,py,{align:'center'});}
  }
  function chart(p) {
    room(72);
    drawChart(p,47,y+28,26,80,y+10,10);
    y+=59;paragraph(ratioNote,9);
  }
  function chartOverview(people,offset=0) {
    const gap=8,columnWidth=(width-32-gap)/2;
    pdf.setFont('Poppins','semibold');pdf.setFontSize(13);
    const names=people.map((p,i)=>pdf.splitTextToSize(`Orang ${offset+i+1}: ${p.name}`,columnWidth-12));
    const nameHeight=Math.max(...names.map(lines=>lines.length))*6;
    const cardHeight=94+nameHeight;
    room(cardHeight+20);
    paragraph(couple?'Life Core pasangan':'Life Core anggota',16);
    const top=y;
    people.forEach((person,i)=>{
      const left=16+i*(columnWidth+gap),centerX=left+columnWidth/2;
      pdf.setDrawColor('#d4dfda');pdf.setLineWidth(.3);
      pdf.roundedRect(left,top,columnWidth,cardHeight,3,3,'S');
      pdf.setFont('Poppins','semibold');pdf.setFontSize(13);pdf.setTextColor('#20382f');
      names[i].forEach((line,j)=>pdf.text(line,centerX,top+9+j*6,{align:'center'}));
      pdf.setFont('Poppins','normal');pdf.setFontSize(9);
      pdf.text('Tanggal lahir '+person.dob,centerX,top+10+nameHeight,{align:'center'});
      drawChart(person,centerX,top+37+nameHeight,22,centerX-27,top+68+nameHeight,6.5);
    });
    y=top+cardHeight+8;paragraph(ratioNote,9);
  }
  paragraph('Numerology Pythagoras MKS',20);
  if(!couple){
    paragraph(modes[r.mode],14);
    const company=r.mode==='company';
    table(['Nama Depan','Nama Tengah','Nama Belakang',company?'Tanggal Berdiri Perusahaan':'Tanggal Lahir'],
      r.people.map(p=>[...p.nameParts,p.dob]));
  }
  if(couple){
    chartOverview(r.people);
    newPage();
    paragraph('Perbandingan pasangan',16);comparingTable();
  }else if(r.mode==='group'){
    for(let offset=0;offset<r.people.length;offset+=2){
      chartOverview(r.people.slice(offset,offset+2),offset);
    }
    newPage();paragraph('Perbandingan anggota',16);comparingTable();
  }else{
    const p=r.people[0];
    paragraph('Life Core',16);chart(p);
    newPage();paragraph('Hasil pembacaan',16);
    comparingTable();
    paragraph(lessonNote,9);
    newPage();paragraph('Karakter angka',16);
    for(const [title,text] of characterRows(p)){
      pdf.setFont('Poppins','normal');pdf.setFontSize(11);
      room(17+pdf.splitTextToSize(text,width-32).length*5.28);
      paragraph(title.replace(/\uFFFD/g,'·'),12);paragraph(text);
    }
  }
  pdf.addPage();
  const summaryWidth=Math.min(width-48,156);
  const summaryLeft=(width-summaryWidth)/2;
  pdf.setFont('Poppins','semibold');pdf.setFontSize(20);pdf.setTextColor('#20382f');
  pdf.text('Summary',summaryLeft,30);
  y=46;
  pdf.setFont('Poppins','normal');pdf.setFontSize(11);
  for(const block of (r.summary||r.fallback).trim().split(/\r?\n\s*\n/)){
    for(const line of pdf.splitTextToSize(block,summaryWidth)){
      if(y>height-24){pdf.addPage();y=28;}
      pdf.text(line,summaryLeft,y);y+=6.5;
    }
    y+=4;
  }
  paragraph('Bacaan simbolik untuk refleksi, bukan asesmen atau prediksi.',9);
  if(r.addon)for(const p of r.people){
    newPage();paragraph('Siklus waktu',16);paragraph(p.name,12);
    table(['Periode','Tahun / usia','Angka'],cycleRows(p).map(([label,...rest])=>[label.replace(/\uFFFD/g,'·'),...rest]));
    paragraph(essenceNote,9);
  }
  const pages=pdf.getNumberOfPages();
  for(let page=1;page<=pages;page++){
    pdf.setPage(page);pdf.setDrawColor('#cfdad4');pdf.setLineWidth(.2);
    pdf.line(16,height-13,width-16,height-13);
    pdf.setFont('Poppins','normal');pdf.setFontSize(8);pdf.setTextColor('#53675c');
    pdf.text('Numerology Pythagoras MKS',16,height-8);
    pdf.text(`${page} / ${pages}`,width-16,height-8,{align:'right'});
  }
  return pdf;
}
export async function downloadReport(record) {
  buildPDF(record,await loadFonts()).save(`Numerology Pythagoras MKS - ${modes[record.mode].split(' /')[0]} - ${record.id.slice(0,8)}.pdf`);
}
