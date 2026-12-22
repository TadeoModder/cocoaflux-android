import scrypt from 'scrypt-js'
const hex = (b: Uint8Array) => Array.from(b, x => x.toString(16).padStart(2, "0")).join("")
const hexed = (b: Uint8Array) => Object.assign(b, { toString: () => hex(b) })
const bytes = (s: string) => new TextEncoder().encode(s)
export const randomUUID = () => crypto.randomUUID()
export const randomBytes = (n: number) => hexed(crypto.getRandomValues(new Uint8Array(n)))
export const scryptSync = (p: string, salt: string, n: number) => hexed(new Uint8Array(scrypt.syncScrypt(bytes(p), bytes(salt), 16384, 8, 1, n)))
export const timingSafeEqual = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i])
export const randomInt = (a: number, b: number) => a + Math.floor(Math.random() * (b - a))
