CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(_user_id = auth.uid() or auth.role() = 'service_role', false)
    and exists(select 1 from public.user_roles where user_id = _user_id and role = _role)
$function$;

CREATE TABLE public.admin_bootstrap (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  claimed_by uuid NOT NULL,
  claimed_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.admin_bootstrap FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.admin_bootstrap TO service_role;
ALTER TABLE public.admin_bootstrap ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.admin_bootstrap IS 'One row once the owner has claimed admin; claim_admin() never grants again after that. No policies on purpose: only security definer functions and the service role touch it.';

INSERT INTO public.admin_bootstrap (claimed_by)
SELECT user_id FROM public.user_roles WHERE role = 'admin' ORDER BY user_id LIMIT 1
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.claim_admin()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare ok boolean;
begin
  if auth.uid() is null then return false; end if;
  -- The claim is a one-time bootstrap: once used it never grants the role again,
  -- so removing an admin's role stays in effect.
  if exists (select 1 from public.admin_bootstrap) then
    return exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin');
  end if;
  -- Read the verified email from the auth record, not the token claim.
  select exists (
    select 1 from auth.users u
    where u.id = auth.uid()
      and u.email_confirmed_at is not null
      and lower(u.email) = 'hello@katiadejuan.com'
  ) into ok;
  if not ok then return false; end if;
  insert into public.admin_bootstrap(claimed_by) values (auth.uid()) on conflict do nothing;
  insert into public.user_roles(user_id, role) values (auth.uid(),'admin') on conflict do nothing;
  return true;
end $function$;