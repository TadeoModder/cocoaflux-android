
import './globals'
import '../../server/index'
import { WebSocketServer } from './ws'
let handle: (d: string) => void
const client: any = { onmessage: null,
  addEventListener: (_e: string, f: any) => setTimeout(f),
  send: (d: string) => setTimeout(() => handle(d)) }
const side: any = { send: (d: string) => setTimeout(() => client.onmessage?.({ data: d })), on: (_e: string, f: any) => { handle = f } }
const server = WebSocketServer.last; server.clients.add(side); server.fn(side)
export default client
