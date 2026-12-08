/* global fetch */
import console from 'node:console'
import { readFileSync } from 'node:fs'
const env = Object.fromEntries(
  readFileSync('.env.local', 'utf8')
    .split('\n')
    .filter((line) => line.includes('='))
    .map((line) => {
      const i = line.indexOf('=')
      return [line.slice(0, i), line.slice(i + 1)]
    }),
)
const headers = { apikey: env.VITE_SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' }
for (const [label, path, body] of [
  ['Public catalog', '/rest/v1/rpc/get_cafes', {}],
  ['Auth configuration', '/auth/v1/settings', null],
]) {
  const res = await fetch(env.VITE_SUPABASE_URL + path, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json()
  console.log(
    JSON.stringify({
      check: label,
      status: res.status,
      ...(res.ok
        ? body
          ? { total: data.total }
          : {
              anonymous_enabled: data.external?.anonymous_users ?? data.anonymous_users_enabled,
              signup_disabled: data.disable_signup,
            }
        : { code: data.code, message: data.message ?? data.msg }),
    }),
  )
}
