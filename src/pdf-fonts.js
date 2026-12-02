export const faces={Regular:'normal',Medium:'medium',SemiBold:'semibold',Bold:'bold'};
let pending;

export function loadFonts() {
  if(!pending)pending=Promise.all(Object.keys(faces).map(async face=>{
    const response=await fetch(`${import.meta.env.BASE_URL}fonts/poppins/Poppins-${face}.ttf`);
    if(!response.ok)throw Error(`Poppins ${face} tidak dapat dimuat.`);
    const bytes=new Uint8Array(await response.arrayBuffer());
    if(new DataView(bytes.buffer).getUint32(0)!==0x00010000)throw Error('Berkas Poppins tidak valid.');
    let binary='';
    for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return [face,btoa(binary)];
  })).then(Object.fromEntries).catch(error=>{pending=null;throw error});
  return pending;
}

export function registerFonts(pdf,fonts) {
  for(const [face,style] of Object.entries(faces)){
    const file=`Poppins-${face}.ttf`;
    pdf.addFileToVFS(file,fonts[face]);
    pdf.addFont(file,'Poppins',style);
  }
  pdf.setFont('Poppins','normal');
}
