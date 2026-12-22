import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import {fileURLToPath} from 'node:url'
const at = (f: string) => fileURLToPath(new URL('./src/local/' + f, import.meta.url))
export default defineConfig({ base: './', plugins: [react()], resolve: { alias: {
  ws: at('ws.ts'), 'node:crypto': at('crypto.ts'), 'node:fs': at('fs.ts'), nodemailer: at('mail.ts') } } })
