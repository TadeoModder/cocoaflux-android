export const existsSync = (f: string) => localStorage.getItem(f) !== null
export const readFileSync = (f: string, _e?: string) => localStorage.getItem(f)!
export const writeFileSync = (f: string, d: string) => localStorage.setItem(f, d)
