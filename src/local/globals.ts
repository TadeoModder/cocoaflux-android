const g = globalThis as any
g.process = { env: {} }
g.Buffer = { from: (h: string) => new Uint8Array((h.match(/../g) ?? []).map(x => parseInt(x, 16))) }
