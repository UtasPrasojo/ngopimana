import { createClient } from '@supabase/supabase-js'
// Public read gateway: pending photos never leave the private bucket through this endpoint.
Deno.serve(async (request: Request) => {
  if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405})
  const id = new URL(request.url).searchParams.get('id') || ''
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return new Response(null,{status:404})
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Object.values(JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}'))[0] as string
  const admin = createClient(Deno.env.get('SUPABASE_URL')!,key,{auth:{persistSession:false,autoRefreshToken:false}})
  const {data: proposal,error} = await admin.from('cafe_submissions').select('front_path,cafe_id').eq('id',id).eq('status','approved').maybeSingle()
  if (error) return new Response(null,{status:503})
  if (!proposal) return new Response(null,{status:404})
  const cafe = await admin.from('coffee_shops').select('id').eq('id',proposal.cafe_id).eq('is_active',true).eq('image_path',`community/${id}`).maybeSingle()
  if (cafe.error) return new Response(null,{status:503})
  if (!cafe.data) return new Response(null,{status:404})
  const photo = await admin.storage.from('cafe-submissions').download(proposal.front_path)
  if (photo.error || !photo.data) return new Response(null,{status:404})
  return new Response(request.method==='HEAD'?null:photo.data,{headers:{'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff','Cache-Control':'private, max-age=0, must-revalidate','Access-Control-Allow-Origin':'*'}})
})
