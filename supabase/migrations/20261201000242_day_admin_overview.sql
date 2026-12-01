-- Owner membership is provisioned separately. Never seed personal account IDs here.
create schema day_admin_private;
revoke all on schema day_admin_private from public, anon, authenticated;
grant usage on schema day_admin_private to authenticated;

create table day_admin_private.members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table day_admin_private.members enable row level security;
revoke all on table day_admin_private.members from public, anon, authenticated;

create function day_admin_private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (
    select 1 from day_admin_private.members m join auth.users u on u.id = m.user_id
    where m.user_id = auth.uid() and u.email_confirmed_at is not null and u.deleted_at is null
  );
$$;
revoke all on function day_admin_private.is_admin() from public, anon, authenticated;
grant execute on function day_admin_private.is_admin() to authenticated;

create function day_admin_private.overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not day_admin_private.is_admin() then
    raise exception 'Owner access required' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'accounts', (select count(*) from auth.users where deleted_at is null),
    'newAccounts7d', (select count(*) from auth.users where deleted_at is null and created_at >= now() - interval '7 days'),
    'photos', (select count(*) from storage.objects where bucket_id = 'day-photos'),
    'aiRequestsWindow', (select coalesce(sum(request_count), 0) from public.ai_rate_limits where window_start >= now() - interval '10 minutes'),
    'generatedAt', now()
  );
end;
$$;
revoke all on function day_admin_private.overview() from public, anon, authenticated;
grant execute on function day_admin_private.overview() to authenticated;

-- Exposed wrappers retain invoker privileges; elevated reads stay in the private schema.
create function public.day_admin_access() returns boolean
language sql stable security invoker set search_path = '' as $$ select day_admin_private.is_admin(); $$;
create function public.day_admin_overview() returns jsonb
language sql stable security invoker set search_path = '' as $$ select day_admin_private.overview(); $$;
revoke all on function public.day_admin_access() from public, anon, authenticated;
revoke all on function public.day_admin_overview() from public, anon, authenticated;
grant execute on function public.day_admin_access() to authenticated;
grant execute on function public.day_admin_overview() to authenticated;
