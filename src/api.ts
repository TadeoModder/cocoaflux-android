import ws from './local/socket'
export const serverUrl=''
const ready=new Promise(r=>ws.addEventListener('open',r))
const wait=new Map<number,[Function,Function]>()
let n=0
export const on:{sync?:()=>void;signal?:(from:string,d:any)=>void}={}
ws.onmessage=e=>{const m=JSON.parse(e.data)
  if(m.sync)return on.sync?.()
  if(m.signal)return on.signal?.(m.from,m.signal)
  const p=wait.get(m.id);wait.delete(m.id);if(m.err){alert(m.err);p?.[1](m.err)}else p?.[0](m.res)}
export async function api(a:string,args:object={}):Promise<any>{await ready;return new Promise((ok,no)=>{wait.set(++n,[ok,no]);ws.send(JSON.stringify({...args,a,id:n}))})}
export const pick=(accept='image/*')=>new Promise<{name:string;data:string}>(ok=>{const i=document.createElement('input');i.type='file';i.accept=accept
  i.onchange=()=>{const f=i.files![0];if(f.size>2e6)return alert('Máximo 2 MB');const r=new FileReader();r.onload=()=>ok({name:f.name,data:r.result as string});r.readAsDataURL(f)};i.click()})
