'use strict';
(() => {
const $=id=>document.getElementById(id);
const state={items:[],warnings:[],pdfBusy:false,pendingSavedFile:null};
const HTML_TAGS=new Set('p div span br b strong i em u sub sup ul ol li table thead tbody tfoot tr td th blockquote pre code h3 h4 hr img'.split(' '));
const MATH_TAGS=new Set('math mrow mi mn mo mtext mspace ms mfrac msqrt mroot msub msup msubsup munder mover munderover mfenced mtable mtr mtd menclose mpadded mphantom mstyle semantics'.split(' '));
const SVG_TAGS=new Set('svg g path rect circle ellipse line polyline polygon text tspan defs use symbol'.split(' '));
let mediaSequence=0;
function fragment(html){const t=document.createElement('template');t.innerHTML=html;return t.content;}
function clean(input){
 const holder=fragment(input);
 holder.querySelectorAll('.katex,mjx-container').forEach(el=>{const math=el.querySelector('math');if(math)el.replaceWith(math.cloneNode(true));});
 const prefix='m'+(++mediaSequence)+'-';const ids=new Map(Array.from(holder.querySelectorAll('[id]')).map(el=>[el.id,prefix+el.id]));
 function copy(node){
  if(node.nodeType===Node.TEXT_NODE)return window.PaperLinkedImages.preview(node.textContent.trim())||document.createTextNode(node.textContent);
  if(node.nodeType!==Node.ELEMENT_NODE)return document.createDocumentFragment();
  const tag=node.localName.toLowerCase();
  if(tag==='a'){const image=window.PaperLinkedImages.preview(node.getAttribute('href'));if(image)return image;}
  if(['script','style','iframe','object','embed','link','meta','input','button','textarea','select','annotation','annotation-xml'].includes(tag)||node.matches('.qwr-your-answer,.fas,.fa,[title="Correct option"],[title="Your answer"]'))return document.createDocumentFragment();
  if(tag==='canvas'){const p=document.createElement('span');p.className='missing-media';p.textContent='Canvas diagram missing. Attach a screenshot of this diagram.';return p;}
  if(tag==='img'){
   const src=node.getAttribute('src')||'';
   const linked=window.PaperLinkedImages.preview(src,node.getAttribute('alt')||'Question diagram');if(linked)return linked;
   if(!/^data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(src)){
    const p=document.createElement('span');p.className='missing-media';p.textContent='Image missing. Attach the original diagram or a screenshot.';return p;
   }
   const img=document.createElement('img');img.src=src;img.alt=node.getAttribute('alt')||'Question diagram';return img;
  }
  let out;
  if(MATH_TAGS.has(tag)){out=document.createElementNS('http://www.w3.org/1998/Math/MathML',tag);for(const a of ['display','mathvariant','stretchy','fence','separator','lspace','rspace','columnalign','rowalign','linethickness'])if(node.hasAttribute(a))out.setAttribute(a,node.getAttribute(a));}
  else if(SVG_TAGS.has(tag)){
   out=document.createElementNS('http://www.w3.org/2000/svg',tag);
   for(const a of ['viewBox','width','height','d','x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','points','transform','stroke-width','font-size','text-anchor','preserveAspectRatio'])if(node.hasAttribute(a))out.setAttribute(a,node.getAttribute(a));
   for(const a of ['fill','stroke']){const v=node.getAttribute(a);if(v&&/^(none|currentColor|[a-z]+|#[a-f0-9]{3,8})$/i.test(v))out.setAttribute(a,v);}
   if(node.id)out.id=ids.get(node.id);
   if(tag==='use'){const ref=node.getAttribute('href')||node.getAttribute('xlink:href')||'';if(ref.startsWith('#')&&ids.has(ref.slice(1)))out.setAttribute('href','#'+ids.get(ref.slice(1)));else{const p=document.createElement('span');p.className='missing-media';p.textContent='Formula drawing reference missing. Attach a screenshot.';return p;}}
  }else if(HTML_TAGS.has(tag)){out=document.createElement(tag);for(const a of ['colspan','rowspan']){const v=node.getAttribute(a);if(v&&/^\d{1,2}$/.test(v))out.setAttribute(a,v);}}
  else out=document.createDocumentFragment();
  for(const child of node.childNodes)out.append(copy(child));return out;
 }
 const result=document.createElement('div');for(const node of holder.childNodes)result.append(copy(node));return result.innerHTML;
}
function parse(html){
 const root=fragment(html);let table=root.querySelector('.qwr-table');
 if(!table)table=Array.from(root.querySelectorAll('table')).find(t=>{const h=Array.from(t.rows[0]?.cells||[]).map(c=>c.textContent.trim().toLowerCase());return h.includes('question')&&h.some(x=>x.includes('mark'));});
 if(!table)throw Error('No Score Checker question table found. Use normal paste, or open a saved HTML page. Plain-text paste cannot reliably separate questions from responses.');
 const header=Array.from(table.rows[0]?.cells||[]).map(c=>c.textContent.trim().toLowerCase());
 const qi=header.indexOf('question'),mi=header.findIndex(x=>x.includes('mark'));
 if(qi<0||mi<0)throw Error('The question table has an unfamiliar layout. No paper was imported.');
 const items=[];const seen=new Set();let skipped=0;
 for(const row of Array.from(table.rows).slice(1)){
  const cells=Array.from(row.cells);const cell=cells[qi];if(!cell)continue;
  const id=cells[0]?.textContent.trim();if(id&&seen.has(id))continue;if(id)seen.add(id);
  const markText=cells[mi]?.textContent.trim()||'';const mark=markText.match(/^[\d.]+/);const marks=mark?Number(mark[0]):null;
  if(marks===0&&/hall ticket|are you sure|registered by you/i.test(cell.textContent)){skipped++;continue;}
  let prompt=cell.querySelector('.qp-content');let options=Array.from(cell.querySelectorAll('.qwr-option'));
  if(!prompt){prompt=cell.cloneNode(true);prompt.querySelectorAll('.qwr-option,.qwr-your-answer,.fas,.fa').forEach(e=>e.remove());if(/options/i.test(prompt.textContent)&&!options.length)throw Error('Options lost their formatting. Open a saved HTML version of the page instead.');Array.from(prompt.children).filter(e=>e.textContent.trim()==='Options').forEach(e=>e.remove());}
  const content=clean(prompt.innerHTML);const type=markText.match(/MCQ|MSQ|NAT|SA|NUMERIC/i)?.[0]||'';
  const passage=!mark&&/comprehension|passage|directions/i.test(cell.textContent);
  const optionHtml=options.map(o=>{const copy=o.cloneNode(true);copy.querySelectorAll('.qwr-your-answer,i.fas,i.fa,i[title="Correct option"],svg[aria-hidden="true"]').forEach(e=>e.remove());const first=Array.from(copy.childNodes).find(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim());if(first)first.textContent=first.textContent.replace(/^\s*\d{8,}\s*:\s*/,'');return clean(copy.innerHTML);});
  const correctOptions=options.map((option,index)=>option.classList.contains('qwr-option-correct')||option.querySelector('[title="Correct option"]')?index:-1).filter(index=>index>=0);
  if(content.trim())items.push({content,options:optionHtml,correctOptions,marks,type,passage});
 }
 if(!items.length)throw Error('No questions found. The current paper has been kept.');
 return {items,skipped};
}
function setImageLayout(image){
 const textBlock=image.closest('p, div, li, td, th, blockquote, .option-body');
 const inline=Boolean(image.naturalWidth&&image.naturalWidth<=360&&
  image.naturalHeight&&image.naturalHeight<=60&&textBlock?.textContent.trim());
 const changed=image.classList.contains('inline-image')!==inline;
 image.classList.toggle('inline-image',inline);
 return changed;
}
function layoutPaperImages(root){
 root.querySelectorAll('img').forEach(setImageLayout);
}
function sync(){
 layoutPaperImages($('questions'));
 $('preview-title').textContent=$('paper-title').value.trim()||'Subject Name';
 const term=$('term').value,year=$('year').value.trim();
 const validYear=/^\d{4}$/.test(year)&&Number(year)>=2000;
 const complete=!!($('paper-title').value.trim()&&term&&validYear&&$('exam').value.trim());
 $('preview-meta').textContent=[term?[term,year].filter(Boolean).join(' '):'',$('exam').value.trim()].filter(Boolean).join(' — ');
 $('preview-instructions').textContent=$('instructions').value.trim();
 const questions=$('questions').querySelectorAll('.question:not(.passage)').length;
 const missing=$('questions').querySelectorAll('.missing-media,img.linked-image').length;
 $('count').textContent=questions?questions+' questions':'No questions yet';updateAnswerKey();
 const rows=Array.from($('questions').querySelectorAll('.question:not(.passage)'));
 const summary=$('paper-summary');summary.replaceChildren();
 if(questions){const count=document.createElement('span');count.textContent=questions+' question'+(questions===1?'':'s');summary.append(count);if(rows.every(row=>row.dataset.marks!=='')){const marks=document.createElement('span');marks.textContent='Total marks: '+rows.reduce((total,row)=>total+Number(row.dataset.marks),0);summary.append(marks);}}
 const exportDisabled=!questions||!!missing||!complete;
 $('print').disabled=$('print-searchable').disabled=exportDisabled||state.pdfBusy;
 $('download').disabled=exportDisabled;$('clear').disabled=!state.items.length;
 $('status').textContent=questions?(!complete?'Enter subject name, term, year and exam to enable downloads.':missing?`${questions} questions imported. Replace or remove ${missing} missing media placeholder(s) before export.`:`${questions} questions ready. Review formulas and diagrams before exporting.`):'Ready when you are.';
 const tex=/\\\(|\\\[|\\frac\b|\\sqrt\b|\$[^$\n]+\$/.test($('questions').textContent);
 const notices=[...state.warnings];if(questions&&year&&!validYear)notices.push('Enter a four-digit year from 2000 onward.');if($('questions').querySelector('img.linked-image'))notices.push(window.PAPER_IMAGE_SERVICE?'Diagrams are being embedded. If a link has expired, reopen the paper in Score Checker and copy it again.':'Linked diagrams can be previewed. Automatic PDF embedding needs the image service; use the saved-page folder or attach an image meanwhile.');else if(missing)notices.push('Some media did not arrive. Use “Attach figure / formula” under the affected question.');if(tex)notices.push('Raw LaTeX detected. This version does not typeset LaTeX; attach a correctly rendered formula image before sharing.');
 $('notice').hidden=!notices.length;$('notice').textContent=notices.join(' ');
}
function isSubjective(type){return ['SA','NAT','NUMERIC'].includes(type);}
function updateAnswerKey(){
 const questions=Array.from($('questions').querySelectorAll('.question:not(.passage)'));
 $('answer-key').hidden=!questions.length;$('answer-subject').textContent=$('preview-title').textContent;$('answer-list').replaceChildren();
 questions.forEach((question,index)=>{
  const row=document.createElement('div');row.className='answer-item';const number=document.createElement('span');number.className='answer-number';number.textContent='Q'+(index+1)+'.';const answers=document.createElement('div');
  const options=Array.from(question.querySelectorAll('.options>li'));const correct=options.filter(option=>option.classList.contains('correct-answer'));
  for(const option of correct){const choice=document.createElement('div');choice.className='answer-choice';const letter=document.createElement('span');letter.className='answer-letter';letter.textContent=isSubjective(question.dataset.type)?'Answer:':String.fromCharCode(65+options.indexOf(option))+'.';const content=option.querySelector('.option-body').cloneNode(true);content.classList.remove('editable');content.removeAttribute('contenteditable');content.removeAttribute('aria-label');choice.append(letter,content);answers.append(choice);}
  if(!correct.length){answers.className='answer-unknown';answers.textContent='Not available in source.';}row.append(number,answers);$('answer-list').append(row);
 });
}
$('questions').addEventListener('load',event=>{
 const image=event.target;
 if(image instanceof HTMLImageElement&&setImageLayout(image)&&image.closest('.option-body'))updateAnswerKey();
},true);
function editable(el){el.contentEditable='true';el.classList.add('editable');el.setAttribute('aria-label','Edit question or option text');el.addEventListener('input',sync);el.addEventListener('paste',e=>{e.preventDefault();const imageFile=Array.from(e.clipboardData.files).find(f=>/^image\/(png|jpeg|webp|gif)$/.test(f.type));if(imageFile){attachImage(imageFile,el.closest('.question'));return;}const sel=window.getSelection();if(!sel.rangeCount)return;const range=sel.getRangeAt(0);if(!el.contains(range.commonAncestorContainer))return;const html=e.clipboardData.getData('text/html');const safe=html?fragment(clean(html)):document.createTextNode(e.clipboardData.getData('text/plain'));range.deleteContents();range.insertNode(safe);sync();window.PaperLinkedImages.embed($('questions'),sync);});}
function render(){
 $('questions').replaceChildren();let n=0,p=0;
 for(const item of state.items){
  const section=document.createElement('section');section.className='question'+(item.passage?' passage':'');section.dataset.marks=item.marks===null?'':String(item.marks);section.dataset.type=item.type;
  const head=document.createElement('div');head.className='q-head';const label=document.createElement('span');label.className='q-label';label.textContent=item.passage?'PASSAGE '+(++p):'Q'+(++n)+'.';const mark=document.createElement('span');mark.textContent=[item.type,item.marks===null?'':item.marks+' mark'+(item.marks===1?'':'s')].filter(Boolean).join(' · ');head.append(label,mark);
  const content=document.createElement('div');content.className='q-content';content.innerHTML=item.content;editable(content);section.append(head,content);
  if(item.options.length){const list=document.createElement('ol');list.className='options';list.hidden=isSubjective(item.type);item.options.forEach((o,index)=>{const li=document.createElement('li'),body=document.createElement('span');body.className='option-body';body.innerHTML=o;editable(body);li.append(body);if(item.correctOptions.includes(index))li.className='correct-answer';list.append(li);});section.append(list);}
  const tools=document.createElement('div');tools.className='q-tools';const input=document.createElement('input');input.type='file';input.accept='image/png,image/jpeg,image/webp,image/gif';input.hidden=true;const attach=document.createElement('button');attach.textContent='Attach figure / formula';attach.onclick=()=>input.click();input.onchange=()=>attachImage(input.files[0],section);
  const remove=document.createElement('button');remove.textContent='Remove '+(item.passage?'passage':'question');remove.onclick=()=>{state.items=state.items.filter(x=>x!==item);section.remove();let q=0,pass=0;$('questions').querySelectorAll('.question').forEach(s=>s.querySelector('.q-label').textContent=s.classList.contains('passage')?'PASSAGE '+(++pass):'Q'+(++q)+'.');sync();};tools.append(attach,input,remove);section.append(tools);$('questions').append(section);
 }sync();window.PaperLinkedImages.embed($('questions'),sync);
}
async function attachImage(file,section){
 if(!file)return;if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type)||file.size>20*1024*1024){alert('Choose a PNG, JPEG, WebP or GIF image smaller than 20 MB.');return;}
 const reader=new FileReader();reader.onerror=()=>alert('The image could not be read.');reader.onload=()=>{const img=document.createElement('img');img.alt='Attached question diagram or formula';img.src=reader.result;const missing=section.querySelector('.missing-media,img.linked-image');if(missing)missing.replaceWith(img);else section.querySelector('.q-content').append(img);sync();};reader.readAsDataURL(file);
}
function importHTML(html){
 if(html.length>25*1024*1024){$('notice').hidden=false;$('notice').textContent='This page is larger than 25 MB. Copy only the question table or use smaller images.';return;}
 try{const parsed=parse(html);clearSavedPageRequest();state.items=parsed.items;state.warnings=[];render();$('status').textContent+=' Student responses, results and score columns were excluded.';}catch(error){$('notice').hidden=false;$('notice').textContent=error.message;}
}
$('paste').addEventListener('paste',e=>{e.preventDefault();const html=e.clipboardData.getData('text/html');if(!html){$('notice').hidden=false;$('notice').textContent='Only plain text arrived. Copy normally (not “paste as plain text”), or open a saved HTML version. Diagrams and formula structure cannot be recovered from plain text.';return;}importHTML(html);});
$('paste').addEventListener('beforeinput',e=>e.preventDefault());
function clearSavedPageRequest(){state.pendingSavedFile=null;$('saved-page-help').hidden=true;}
async function loadSavedPage(files){
 const result=await window.PaperSavedPage.embedSavedPage(files);
 if(result.missingLocal){
  parse(result.html);state.pendingSavedFile=result.htmlFile;$('notice').hidden=true;
  $('saved-page-message').textContent='This page needs '+result.missingLocal+' separately saved image'+(result.missingLocal===1?'':'s')+'. Choose its _files folder, or the parent folder containing the HTML and images.';
  $('saved-page-help').hidden=false;return;
 }
 importHTML(result.html);
}
$('open-html').onclick=()=>$('html-file').click();
$('open-folder').onclick=()=>{clearSavedPageRequest();$('page-folder').click();};
$('choose-saved-images').onclick=()=>$('page-folder').click();
$('html-file').onchange=async e=>{const file=e.target.files[0];if(!file)return;clearSavedPageRequest();try{await loadSavedPage([file]);}catch(error){$('notice').hidden=false;$('notice').textContent=error.message;}finally{e.target.value='';}};
$('page-folder').onchange=async e=>{if(!e.target.files.length)return;const files=Array.from(e.target.files);if(state.pendingSavedFile)files.push(state.pendingSavedFile);try{await loadSavedPage(files);}catch(error){$('notice').hidden=false;$('notice').textContent=error.message;}finally{e.target.value='';}};
for(const id of ['paper-title','term','year','exam','instructions'])$(id).addEventListener('input',sync);
$('clear').onclick=()=>{clearSavedPageRequest();state.items=[];state.warnings=[];render();};
function paperFilename(){
 return ['paper-title','term','year','exam'].map(id=>$(id).value.trim()).join(' ').replace(/[<>:"/\\|?*\x00-\x1f]/g,' ').replace(/\s+/g,' ').trim();
}
$('print-searchable').onclick=async()=>{
 sync();
 if($('print-searchable').disabled)return;
 try{
  await Promise.all([
   document.fonts.ready,
   ...Array.from($('paper').querySelectorAll('img'),image=>image.decode()),
  ]);
  sync();
  if($('print-searchable').disabled)return;
  const originalTitle=document.title;
  const restoreTitle=()=>{document.title=originalTitle;};
  window.addEventListener('afterprint',restoreTitle,{once:true});
  document.title=paperFilename();
  try{window.print();}
  catch(error){
   window.removeEventListener('afterprint',restoreTitle);
   restoreTitle();
   throw error;
  }
 }catch(error){
  $('notice').textContent='Could not open the printable paper: '+error.message;
  $('notice').hidden=false;
 }
};
$('print').onclick=async()=>{
 sync();if($('print').disabled)return;
 const button=$('print');let failure='';state.pdfBusy=true;button.disabled=true;button.setAttribute('aria-busy','true');
 try{const pdf=await window.PaperPDF.makePDF($('paper'),(done,total)=>{button.textContent='Creating PDF '+done+' / '+total;});pdf.save(paperFilename()+'.pdf');}
 catch(error){failure='PDF could not be created: '+error.message;}
 finally{state.pdfBusy=false;button.textContent='Download image PDF';button.removeAttribute('aria-busy');sync();if(failure){$('notice').hidden=false;$('notice').textContent=failure;}}
};
$('download').onclick=async()=>{
 sync();if($('download').disabled)return;
 const paper=$('paper').cloneNode(true),filename=paperFilename()+'.html';
 await Promise.allSettled(Array.from(paper.querySelectorAll('img'),image=>image.decode()));
 layoutPaperImages(paper);
 paper.querySelectorAll('.q-tools').forEach(e=>e.remove());paper.querySelectorAll('[contenteditable]').forEach(e=>{e.removeAttribute('contenteditable');e.removeAttribute('aria-label');});
 const css=Array.from($('paper-styles').sheet.cssRules,rule=>rule.cssText).join('\n')+'body{margin:24px;background:white} .paper-document{border:0;box-shadow:none} @media print{body{margin:0}}';
 const title=paper.querySelector('#preview-title');
 const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>'+title.innerHTML+'</title><style>'+css+'</style><body>'+paper.outerHTML+'</body></html>';
 const url=URL.createObjectURL(new Blob([html],{type:'text/html'}));const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
const demo='<table class="qwr-table"><tr><th>ID</th><th>Question</th><th>Mark / Type</th><th>Answer</th><th>Score</th></tr><tr><td>1234567890</td><td><div class="qp-content">Evaluate <math xmlns="http://www.w3.org/1998/Math/MathML"><mfrac><mrow><mn>1</mn><mo>+</mo><mn>3</mn></mrow><mn>2</mn></mfrac></math>.</div><span class="qwr-option">1111111111 : 1</span><span class="qwr-option qwr-option-correct">1111111112 : 2<i title="Correct option">✓</i><span class="qwr-your-answer">Your answer</span></span></td><td>1.0<br>MCQ</td><td>PRIVATE ANSWER</td><td>PRIVATE SCORE</td></tr><tr><td>1234567891</td><td><div class="qp-content">Find the area of this rectangle.<svg xmlns="http://www.w3.org/2000/svg" width="240" height="100" viewBox="0 0 240 100"><rect x="20" y="20" width="180" height="60" fill="none" stroke="black"/><text x="100" y="15" font-size="13">6 cm</text><text x="205" y="55" font-size="13">2 cm</text></svg></div><span class="qwr-option">1111111113 : 8 cm²</span><span class="qwr-option">1111111114 : 12 cm²</span></td><td>2.0<br>MCQ</td><td>PRIVATE</td><td>PRIVATE</td></tr></table>';
$('example').onclick=()=>{importHTML(demo);$('paper-title').value='Mathematics — Sample Paper';$('term').value='Sept';$('year').value='2026';$('exam').value='Quiz 2';sync();};
// Parser exports also support the browser checks.
window.PaperStudio={parse,clean,importHTML,demo,paperFilename,layoutPaperImages};sync();
})();
