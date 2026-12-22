import {api,on} from './api'
const peers=new Map<string,RTCPeerConnection>()
let mic:MediaStream|undefined
function peer(id:string){
  const p=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});peers.set(id,p)
  mic!.getTracks().forEach(t=>p.addTrack(t,mic!))
  p.onicecandidate=e=>e.candidate&&api('signal',{to:id,data:{ice:e.candidate}})
  p.ontrack=e=>{const a=new Audio();a.srcObject=e.streams[0];a.play()}
  return p
}
on.signal=async(from,d)=>{if(!mic)return;const p=peers.get(from)??peer(from)
  if(d.ice)return p.addIceCandidate(d.ice)
  await p.setRemoteDescription(d.sdp)
  if(d.sdp.type==='offer'){await p.setLocalDescription();api('signal',{to:from,data:{sdp:p.localDescription}})}}
export function leave(){peers.forEach(p=>p.close());peers.clear();mic?.getTracks().forEach(t=>t.stop());mic=undefined;api('voice')}
export async function join(ch:string){leave();mic=await navigator.mediaDevices.getUserMedia({audio:true})
  for(const id of await api('voice',{ch})){const p=peer(id);await p.setLocalDescription();api('signal',{to:id,data:{sdp:p.localDescription}})}}
