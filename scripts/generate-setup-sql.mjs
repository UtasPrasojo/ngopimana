import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
const migrations = readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort()
const guard = `-- Ngopi Mana initial setup for a project without application tables.
-- Generated from versioned migrations. No DROP / DELETE / TRUNCATE statements.
-- Run in the trusted Supabase SQL Editor. Do not use this file to upgrade an existing installation.
begin;
do $$ begin
 if to_regclass('public.coffee_shops') is not null then
   raise exception 'Ngopi Mana tables already exist. Apply only pending versioned migrations instead.';
 end if;
end $$;
`
writeFileSync('supabase/setup-new-project.sql', guard+migrations.map(f=>`\n-- ${f}\n`+readFileSync(`supabase/migrations/${f}`,'utf8')).join('\n')+'\n'+readFileSync('supabase/seed.sql','utf8')+'\ncommit;\n')
