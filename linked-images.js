'use strict';
(() => {
function sourceURL(value){
 try{const url=new URL(value);return url.protocol==='https:'&&url.hostname==='storage.googleapis.com'&&url.pathname.startsWith('/score-checker/qpimages/')&&!url.username&&!url.password?url.href:null;}catch{return null;}
}
function preview(value,alt='Question diagram'){
 const url=sourceURL(value);if(!url)return null;
 const image=document.createElement('img');image.src=url;image.alt=alt;image.referrerPolicy='no-referrer';image.className='linked-image';image.dataset.sourceUrl=url;
 image.addEventListener('error',()=>{image.alt='Diagram could not load. Copy the source page again or attach the image.';});return image;
}
async function embed(root,onChange=()=>{}){
 const endpoint=window.PAPER_IMAGE_SERVICE;if(!endpoint)return;
 const images=Array.from(root.querySelectorAll('img.linked-image'));
 const responses=new Map();
 for(const image of images){
  if(!root.contains(image))continue;
  const url=image.dataset.sourceUrl;if(!sourceURL(url))continue;
  try{
   if(!responses.has(url))responses.set(url,(async()=>{
    const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url}),credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw Error((await response.text()).slice(0,200));
    const blob=await response.blob();if(!/^image\/(png|jpeg|gif|webp)$/.test(blob.type)||blob.size>4*1024*1024)throw Error('Unsupported or oversized image.');
    return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Could not embed image.'));reader.readAsDataURL(blob);});
   })());
   const data=await responses.get(url);if(!root.contains(image))continue;
   image.src=data;delete image.dataset.sourceUrl;image.classList.remove('linked-image');image.removeAttribute('title');
  }catch(error){if(root.contains(image))image.title=error.message;}
  onChange();
 }
}
window.PaperLinkedImages={sourceURL,preview,embed};
})();
