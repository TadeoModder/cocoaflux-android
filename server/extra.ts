import {randomUUID as uid,randomInt} from 'node:crypto'
import nodemailer from 'nodemailer'
const need=(x:any,m='No permitido')=>{if(!x)throw Error(m);return x}
const text=(v:any,max=200)=>{need(typeof v==='string'&&v.length<=max,'Dato no válido');return v.trim()}
const tries=new Map<string,number[]>()
export function limit(key:string){const now=Date.now(),l=(tries.get(key)??[]).filter(t=>now-t<600000);need(l.length<8,'Demasiados intentos, espera 10 minutos');tries.set(key,[...l,now])}
export function mail(u:any){
  if(!process.env.SMTP_URL)return false
  u.code=String(randomInt(100000,1000000))
  nodemailer.createTransport(process.env.SMTP_URL).sendMail({from:process.env.MAIL_FROM,to:u.email,subject:'Tu código de CocoaFlux',text:u.code}).catch(e=>console.error(e.message))
  return true
}
export function moderate(s:any,msg:string,author:string){
  if(author===s.owner)return
  for(const b of s.bots??[])if(b.kind==='guard')need(!b.trigger.split(',').some((w:string)=>w.trim()&&msg.toLowerCase().includes(w.trim().toLowerCase())),'Coco Guard bloqueó tu mensaje')
}
export function botReply(s:any,ch:string,msg:string,post:Function){
  for(const b of s.bots??[])if(b.kind==='command'&&msg.trim()===b.trigger)post(ch,'system',{text:b.reply,bot:b.name})
}
export function extra(db:any,a:any,me:string,access:Function){
  if(a.a==='editMsg'||a.a==='delMsg'){
    const m=need(db.messages.find((m:any)=>m.id===a.msg)),{s}=access(m.ch,me)
    if(a.a==='delMsg'){need(m.author===me||s?.owner===me);db.messages.splice(db.messages.indexOf(m),1);return}
    need(m.author===me);const t=need(text(a.text,2000));if(s)moderate(s,t,me);m.text=t;m.edited=true;return
  }
  const s=need(db.servers.find((s:any)=>s.id===a.server&&s.owner===me))
  switch(a.a){
    case 'delChannel':s.channels=s.channels.filter((c:any)=>c.id!==a.channel);db.messages=db.messages.filter((m:any)=>m.ch!==a.channel);return
    case 'delServer':{const ids=s.channels.map((c:any)=>c.id);db.messages=db.messages.filter((m:any)=>!ids.includes(m.ch));db.servers.splice(db.servers.indexOf(s),1);return}
    case 'removeRole':{const m=need(s.members.find((m:any)=>m.id===a.user));m.roles=m.roles.filter((r:string)=>r!==a.role);return}
    case 'unban':s.bans=s.bans.filter((i:string)=>i!==a.user);return
    case 'addBot':{
      need(['guard','greeter','command'].includes(a.kind))
      if(a.kind==='greeter'){s.welcome=need(text(a.reply));return}
      need((s.bots??=[]).length<20);s.bots.push({id:uid(),kind:a.kind,name:text(a.name||'Coco Guard',30),trigger:need(text(a.trigger)),reply:text(a.reply??'',500)});return}
    case 'delBot':s.bots=(s.bots??[]).filter((b:any)=>b.id!==a.bot);return
    default:throw Error('Acción desconocida')
  }
}
