-- Explicit one-time bootstrap for the account requested by the project owner.
-- NOT part of migrations or normal catalog seeding. Running again rotates its password.
-- Only the trusted SQL operator can execute this file. The result contains a password:
-- do not save the result to source control or application logs.
with credentials as materialized (
 select 'Nm!' || encode(extensions.gen_random_bytes(12),'hex') || '7a' as password
), activated as (
 update auth.users u set
  encrypted_password=extensions.crypt(c.password,extensions.gen_salt('bf',12)),
  email_confirmed_at=coalesce(u.email_confirmed_at,now()),
  confirmation_token='', recovery_token='',
  email_change_token_new='', email_change_token_current='', email_change='',
  raw_user_meta_data=coalesce(u.raw_user_meta_data,'{}'::jsonb)||'{"email_verified":true}'::jsonb,
  updated_at=now()
 from credentials c
 where u.id='4e0f8ae5-1af3-41ba-a621-b7f9b08f7d37'::uuid
  and u.email='adminngopimana@gmail.com' and u.is_anonymous=false
  and exists(select 1 from public.admin_users a where a.user_id=u.id)
 returning u.id,u.email
)
select a.id,a.email,c.password from activated a cross join credentials c;
