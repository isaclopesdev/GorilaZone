import { writeFile } from 'node:fs/promises'
import { openapi } from '../src/docs/openapi.ts'

await writeFile(new URL('../docs/openapi.json', import.meta.url), JSON.stringify(openapi, null, 2) + '\n')
console.log('Contrato exportado em docs/openapi.json.')
