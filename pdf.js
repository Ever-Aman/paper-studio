'use strict';
(() => {
function pageCut(canvas,start,limit){
 const end=Math.min(canvas.height,start+limit);if(end===canvas.height)return end;
 const context=canvas.getContext('2d');
 for(let y=end;y>Math.max(start+limit*.7,end-120);y--){
  const row=context.getImageData(0,y-1,canvas.width,1).data;let blank=true;
  for(let x=0;x<row.length;x+=4){if(row[x]<238||row[x+1]<238||row[x+2]<238){blank=false;break;}}
  if(blank)return y;
 }
 return end;
}
async function makePDF(paper,onProgress=()=>{}){
 if(!window.jspdf||!window.htmlToImage)throw Error('PDF tools did not load. Reload this page and try again.');
 const stage=paper.cloneNode(true);stage.id='pdf-paper';stage.className='paper-document pdf-render';stage.querySelectorAll('.q-tools').forEach(e=>e.remove());stage.querySelectorAll('[contenteditable]').forEach(e=>e.removeAttribute('contenteditable'));document.body.append(stage);
 try{
  await document.fonts.ready;await Promise.all(Array.from(stage.querySelectorAll('img')).map(img=>img.decode()));
  window.PaperStudio.layoutPaperImages(stage);
  const pdf=new window.jspdf.jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});
  const margin=18,width=174,bottom=276,height=258;let y=margin;
  const blocks=[stage.querySelector('.paper-header'),...stage.querySelectorAll('.question'),stage.querySelector('.paper-footer'),stage.querySelector('.answer-header'),...stage.querySelectorAll('.answer-item'),stage.querySelector('.answer-note')].filter(Boolean);
  for(let i=0;i<blocks.length;i++){
   if(blocks[i].classList.contains('answer-header')){pdf.addPage();y=margin;}
   onProgress(i+1,blocks.length);
   const canvas=await window.htmlToImage.toCanvas(blocks[i],{pixelRatio:2,backgroundColor:'#ffffff',skipFonts:true});
   if(!canvas.width||!canvas.height)throw Error('A question could not be rendered. Review its content and try again.');
   const scale=width/canvas.width,blockHeight=canvas.height*scale;
   if(blockHeight<=height&&y>margin&&y+blockHeight>bottom){pdf.addPage();y=margin;}
   let offset=0;
   while(offset<canvas.height){
    let room=Math.floor((bottom-y)/scale);
    if(room<30){pdf.addPage();y=margin;room=Math.floor(height/scale);}
    const end=pageCut(canvas,offset,room),slice=document.createElement('canvas');slice.width=canvas.width;slice.height=end-offset;
    slice.getContext('2d').drawImage(canvas,0,offset,canvas.width,slice.height,0,0,canvas.width,slice.height);
    pdf.addImage(slice,'PNG',margin,y,width,slice.height*scale,undefined,'FAST');y+=slice.height*scale;offset=end;
    if(offset<canvas.height){pdf.addPage();y=margin;}
   }
   y+=blocks[i].classList.contains('question')?3:5;
  }
  const subject=paper.querySelector('h2')?.textContent||'Question Paper';
  const pages=pdf.internal.getNumberOfPages();
  for(let page=1;page<=pages;page++){
   pdf.setPage(page);pdf.setFont('times','normal');pdf.setFontSize(8);pdf.setTextColor(0);pdf.setDrawColor(0);pdf.setLineWidth(.15);
   if(page>1){pdf.text(pdf.splitTextToSize(subject,174)[0],18,11);pdf.line(18,14,192,14);}
   pdf.text('Page '+page+' of '+pages,105,287,{align:'center'});
  }
  pdf.setProperties({title:subject,creator:'Paper Studio'});return pdf;
 }finally{stage.remove();}
}
window.PaperPDF={makePDF,pageCut};
})();
