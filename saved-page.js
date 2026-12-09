'use strict';
(() => {
const MAX=25*1024*1024;
function path(value){try{return decodeURIComponent(value).replace(/\\/g,'/').replace(/^\/+|^\.\//g,'');}catch{return value;}}
const filePath=file=>path(file.webkitRelativePath||file.name);
async function embedSavedPage(fileList){
 const files=Array.from(fileList);
 const htmlFiles=files.filter(f=>/\.html?$/i.test(f.name));
 if(!htmlFiles.length)throw Error('Choose the parent folder containing both the saved .html page and its _files folder.');
 const depth=Math.min(...htmlFiles.map(f=>filePath(f).split('/').length));
 const candidates=htmlFiles.filter(f=>filePath(f).split('/').length===depth);
 if(candidates.length!==1)throw Error('Keep one saved question page and its _files folder together in a separate folder, then select that folder.');
 const htmlFile=candidates[0];if(htmlFile.size>MAX)throw Error('The saved HTML page must be smaller than 25 MB.');
 const template=document.createElement('template');template.innerHTML=await htmlFile.text();
 const base=new URL(filePath(htmlFile),'https://saved-page.invalid/');
 const byPath=new Map(files.map(f=>[filePath(f),f]));
 const byName=new Map();for(const file of files){const name=filePath(file).split('/').pop();byName.set(name,[...(byName.get(name)||[]),file]);}
 const table=template.content.querySelector('.qwr-table')||Array.from(template.content.querySelectorAll('table')).find(t=>Array.from(t.rows[0]?.cells||[]).some(c=>c.textContent.trim().toLowerCase()==='question'));
 const questionIndex=Array.from(table?.rows[0]?.cells||[]).findIndex(c=>c.textContent.trim().toLowerCase()==='question');
 const questionImages=new Set(Array.from(table?.rows||[]).slice(1).flatMap(row=>Array.from(row.cells[questionIndex]?.querySelectorAll('img')||[])));
 const encoded=new Map();let embedded=0,missingLocal=0;
 for(const image of template.content.querySelectorAll('img')){
  const src=image.getAttribute('src')||image.getAttribute('data-src')||'';if(!src||src.startsWith('data:'))continue;
  let resolved;try{resolved=new URL(src,base);}catch{continue;}
  const full=path(resolved.pathname);const basename=full.split('/').pop();
  const file=byPath.get(full)||(byName.get(basename)?.length===1?byName.get(basename)[0]:null);
  if(!file){if(questionImages.has(image)&&(resolved.hostname==='saved-page.invalid'||['file:','cid:','blob:'].includes(resolved.protocol)))missingLocal++;continue;}
  if(file.size>20*1024*1024)throw Error('An image is larger than 20 MB. Resize it before importing.');
  const svg=file.type==='image/svg+xml'||/\.svg$/i.test(file.name);
  if(svg){const t=document.createElement('template');t.innerHTML=await file.text();const drawing=t.content.querySelector('svg');if(drawing){image.replaceWith(drawing);embedded++;}continue;}
  const match=file.name.match(/\.(png|jpe?g|gif|webp)$/i);const mime=/^image\/(png|jpeg|gif|webp)$/.test(file.type)?file.type:match?'image/'+(match[1].toLowerCase().replace('jpg','jpeg')):null;
  if(!mime)continue;
  if(!encoded.has(file))encoded.set(file,await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve('data:'+mime+';base64,'+String(reader.result).split(',')[1]);reader.onerror=()=>reject(Error('A saved image could not be read.'));reader.readAsDataURL(file);}));
  image.setAttribute('src',encoded.get(file));image.removeAttribute('srcset');embedded++;
 }
 const html=template.innerHTML;if(html.length>MAX)throw Error('The page and embedded images exceed 25 MB. Use smaller images or import a smaller paper.');
 return {html,embedded,missingLocal,htmlFile};
}
window.PaperSavedPage={embedSavedPage};
})();
