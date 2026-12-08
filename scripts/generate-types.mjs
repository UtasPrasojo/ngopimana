import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
// Do not truncate the checked-in types if generation fails.
const output = execFileSync(
  'npx',
  ['supabase', 'gen', 'types', 'typescript', '--schema', 'public'],
  { encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'] },
)
writeFileSync('src/types/database.types.ts', output)
