const ALLOWED_ORIGINS=new Set(['https://ever-aman.github.io','http://127.0.0.1:8765','http://localhost:8765']);
const IMAGE_TYPES=new Set(['image/png','image/jpeg','image/gif','image/webp']);
async function boundedBody(stream,limit){
 if(!stream)return new Uint8Array();const reader=stream.getReader(),parts=[];let size=0;
 try{while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>limit){await reader.cancel();throw Error('size');}parts.push(value);}}finally{reader.releaseLock();}
 const result=new Uint8Array(size);let offset=0;for(const part of parts){result.set(part,offset);offset+=part.length;}return result;
}
export async function handleImage(request,fetchImage=fetch){
 const origin=request.headers.get('Origin');
 if(!ALLOWED_ORIGINS.has(origin)&&origin!==new URL(request.url).origin)return new Response('Origin not allowed',{status:403});
 const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'};
 const reply=(message,status)=>new Response(message,{status,headers});
 if(!['/api/image','/image'].includes(new URL(request.url).pathname))return reply('Not found',404);
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(request.method!=='POST')return reply('Use POST',405);
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return reply('Use JSON',415);
 let url;
 try{const input=JSON.parse(new TextDecoder().decode(await boundedBody(request.body,10000)));url=new URL(input.url);}catch{return reply('Invalid image request',400);}
 if(url.protocol!=='https:'||url.hostname!=='storage.googleapis.com'||url.port||url.username||url.password||url.hash||!url.pathname.startsWith('/score-checker/qpimages/')||url.pathname.includes('..')||!url.searchParams.has('X-Goog-Signature'))return reply('Only signed Score Checker question images are supported',400);
 try{
  const response=await fetchImage(url.href,{method:'GET',redirect:'error',headers:{Accept:'image/png,image/jpeg,image/gif,image/webp'},signal:AbortSignal.timeout(15000)});
  if(!response.ok)return reply([400,403].includes(response.status)?'Image link expired. Reopen the paper in Score Checker and copy it again.':'The source image could not be loaded.',[400,403].includes(response.status)?410:502);
  const type=(response.headers.get('Content-Type')||'').split(';')[0].toLowerCase();if(!IMAGE_TYPES.has(type))return reply('Unsupported image format',415);
  const bytes=await boundedBody(response.body,4*1024*1024);
  return new Response(bytes,{headers:{...headers,'Content-Type':type,'Content-Length':String(bytes.length)}});
 }catch{return reply('Image download failed or exceeds 4 MB. Try again or attach the image.',502);}
}
export default {fetch(request){return handleImage(request);}};
