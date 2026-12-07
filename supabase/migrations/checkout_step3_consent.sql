create table if not exists public.lda_agreement_acceptances (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references auth.users(id),
  shopify_order_id text,
  agreement_version text not null check (btrim(agreement_version) <> ''),
  agreement_snapshot jsonb not null
    check (jsonb_typeof(agreement_snapshot) = 'object'),
  all_terms_accepted boolean not null check (all_terms_accepted),
  signer_name text not null check (btrim(signer_name) <> ''),
  signed_at timestamptz not null default now()
);

create index if not exists lda_agreement_acceptances_client_signed_at_idx
  on public.lda_agreement_acceptances (client_id, signed_at desc);

create index if not exists lda_agreement_acceptances_shopify_order_id_idx
  on public.lda_agreement_acceptances (shopify_order_id)
  where shopify_order_id is not null;

alter table public.lda_agreement_acceptances enable row level security;

revoke all on public.lda_agreement_acceptances from anon, authenticated;
grant select on public.lda_agreement_acceptances to authenticated;
grant all on public.lda_agreement_acceptances to service_role;

drop policy if exists "Clients can read own LDA agreements"
  on public.lda_agreement_acceptances;
create policy "Clients can read own LDA agreements"
  on public.lda_agreement_acceptances
  for select to authenticated
  using (client_id = (select auth.uid()));

drop policy if exists "Staff can read LDA agreements"
  on public.lda_agreement_acceptances;
create policy "Staff can read LDA agreements"
  on public.lda_agreement_acceptances
  for select to authenticated
  using (public.is_staff_mfa());

create or replace function public.submit_lda_agreement_acceptance(
  p_agreement_version text,
  p_agreement_snapshot jsonb,
  p_all_terms_accepted boolean,
  p_signer_name text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_acceptance_id uuid;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  if p_agreement_version is null or btrim(p_agreement_version) = ''
    or p_agreement_snapshot is null
    or jsonb_typeof(p_agreement_snapshot) is distinct from 'object'
    or p_all_terms_accepted is distinct from true
    or p_signer_name is null or btrim(p_signer_name) = '' then
    raise exception 'invalid agreement acceptance' using errcode = '22023';
  end if;

  if jsonb_typeof(p_agreement_snapshot -> 'acknowledgments') is distinct from 'array' then
    raise exception 'agreement acknowledgments are required' using errcode = '22023';
  end if;

  if jsonb_array_length(p_agreement_snapshot -> 'acknowledgments') = 0 then
    raise exception 'agreement acknowledgments are required' using errcode = '22023';
  end if;

  if exists (
    select 1
      from jsonb_array_elements(p_agreement_snapshot -> 'acknowledgments') as item
     where jsonb_typeof(item) is distinct from 'object'
        or btrim(coalesce(item ->> 'key', '')) = ''
        or btrim(coalesce(item ->> 'label', '')) = ''
        or item ->> 'accepted' is distinct from 'true'
  ) then
    raise exception 'all agreement acknowledgments must be accepted' using errcode = '22023';
  end if;

  insert into public.lda_agreement_acceptances (
    client_id,
    agreement_version,
    agreement_snapshot,
    all_terms_accepted,
    signer_name
  )
  values (
    auth.uid(),
    btrim(p_agreement_version),
    p_agreement_snapshot,
    p_all_terms_accepted,
    btrim(p_signer_name)
  )
  returning id into v_acceptance_id;

  return v_acceptance_id;
end;
$$;

revoke all on function public.submit_lda_agreement_acceptance(text, jsonb, boolean, text)
  from public, anon, authenticated;
grant execute on function public.submit_lda_agreement_acceptance(text, jsonb, boolean, text)
  to authenticated;
