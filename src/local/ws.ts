
export class WebSocket {}
export class WebSocketServer { static last: any; clients = new Set<any>(); fn: any
  constructor(_o?: any) { WebSocketServer.last = this }
  on(_e: string, fn: any) { this.fn = fn } }
