-- ClosetMe: esquema inicial (peças, looks, fotos e cota de IA).
-- Cada usuário só enxerga e altera os próprios dados (Row Level Security).

-- Funções auxiliares que não devem ser expostas pela API ficam no schema "private".
create schema if not exists private;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------------
-- Peças do guarda-roupa
-- ---------------------------------------------------------------------------
create table public.garments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  category text not null check (category in ('top', 'bottom', 'one_piece', 'shoes', 'accessory')),
  color text not null check (color in ('black', 'white', 'gray', 'blue', 'green', 'pink')),
  styles text[] not null check (
    cardinality(styles) between 1 and 5
    and styles <@ array['casual', 'elegant', 'sporty', 'minimalist', 'creative']
  ),
  season text not null check (season in ('summer', 'winter', 'mid_season', 'all_year')),
  -- Caminho da foto no bucket "garment-photos" (sempre dentro da pasta do dono).
  photo_path text check (photo_path is null or photo_path like user_id::text || '/%'),
  created_at timestamptz not null default now()
);

create index garments_user_created_idx on public.garments (user_id, created_at desc);

alter table public.garments enable row level security;

create policy "Usuário lê as próprias peças" on public.garments
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Usuário cria as próprias peças" on public.garments
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Usuário edita as próprias peças" on public.garments
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Usuário exclui as próprias peças" on public.garments
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Looks salvos e suas peças
-- ---------------------------------------------------------------------------
create table public.outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  occasion text not null check (occasion in ('work', 'leisure', 'study')),
  style text not null check (style in ('casual', 'elegant', 'sporty', 'minimalist', 'creative')),
  created_at timestamptz not null default now()
);

create index outfits_user_created_idx on public.outfits (user_id, created_at desc);

create table public.outfit_garments (
  outfit_id uuid not null references public.outfits (id) on delete cascade,
  garment_id uuid not null references public.garments (id) on delete cascade,
  position smallint not null default 0,
  primary key (outfit_id, garment_id)
);

create index outfit_garments_garment_idx on public.outfit_garments (garment_id);

alter table public.outfits enable row level security;
alter table public.outfit_garments enable row level security;

create policy "Usuário lê os próprios looks" on public.outfits
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Usuário cria os próprios looks" on public.outfits
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Usuário exclui os próprios looks" on public.outfits
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Usuário lê as peças dos próprios looks" on public.outfit_garments
  for select to authenticated using (
    exists (
      select 1 from public.outfits o
      where o.id = outfit_id and o.user_id = (select auth.uid())
    )
  );
-- Só é possível ligar peças próprias a looks próprios.
create policy "Usuário monta os próprios looks" on public.outfit_garments
  for insert to authenticated with check (
    exists (
      select 1 from public.outfits o
      where o.id = outfit_id and o.user_id = (select auth.uid())
    )
    and exists (
      select 1 from public.garments g
      where g.id = garment_id and g.user_id = (select auth.uid())
    )
  );
create policy "Usuário remove peças dos próprios looks" on public.outfit_garments
  for delete to authenticated using (
    exists (
      select 1 from public.outfits o
      where o.id = outfit_id and o.user_id = (select auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- Regras de negócio
-- ---------------------------------------------------------------------------

-- Um look é completo com calçado + (peça inteira, ou parte de cima + parte de baixo).
-- Diz se o look continua completo sem a peça informada.
create or replace function private.outfit_complete_without(p_outfit_id uuid, p_garment_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  with remaining as (
    select g.category
    from public.outfit_garments og
    join public.garments g on g.id = og.garment_id
    where og.outfit_id = p_outfit_id and og.garment_id <> p_garment_id
  )
  select
    exists (select 1 from remaining where category = 'shoes')
    and (
      exists (select 1 from remaining where category = 'one_piece')
      or (
        exists (select 1 from remaining where category = 'top')
        and exists (select 1 from remaining where category = 'bottom')
      )
    );
$$;

grant execute on function private.outfit_complete_without(uuid, uuid) to authenticated;

-- Prévia do que acontece com os looks ao excluir uma peça (para a confirmação na tela).
create or replace function public.garment_deletion_impact(p_garment_id uuid)
returns table (affected_count integer, updated_count integer, deleted_count integer)
language sql
stable
security invoker
set search_path = ''
as $$
  with affected as (
    select og.outfit_id,
           private.outfit_complete_without(og.outfit_id, p_garment_id) as still_complete
    from public.outfit_garments og
    where og.garment_id = p_garment_id
  )
  select
    count(*)::integer,
    count(*) filter (where still_complete)::integer,
    count(*) filter (where not still_complete)::integer
  from affected;
$$;

-- Exclui a peça numa única transação: looks que ficariam incompletos são apagados,
-- os demais apenas perdem a peça (RNF10). Retorna o caminho da foto para o app
-- removê-la do Storage.
create or replace function public.delete_garment(p_garment_id uuid)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_photo_path text;
begin
  select g.photo_path into v_photo_path
  from public.garments g
  where g.id = p_garment_id and g.user_id = auth.uid();

  if not found then
    raise exception 'Peça não encontrada.' using errcode = 'P0002';
  end if;

  delete from public.outfits o
  where o.id in (
      select og.outfit_id from public.outfit_garments og where og.garment_id = p_garment_id
    )
    and not private.outfit_complete_without(o.id, p_garment_id);

  -- Remove a peça; as ligações restantes com looks caem em cascata.
  delete from public.garments g where g.id = p_garment_id;

  return v_photo_path;
end;
$$;

-- Salva um look com suas peças numa única transação.
create or replace function public.save_outfit(
  p_occasion text,
  p_style text,
  p_garment_ids uuid[]
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_outfit_id uuid;
begin
  if p_garment_ids is null or cardinality(p_garment_ids) not between 1 and 10 then
    raise exception 'Um look precisa ter entre 1 e 10 peças.' using errcode = '22023';
  end if;

  insert into public.outfits (occasion, style)
  values (p_occasion, p_style)
  returning id into v_outfit_id;

  insert into public.outfit_garments (outfit_id, garment_id, position)
  select v_outfit_id, ids.garment_id, (ids.ord - 1)::smallint
  from unnest(p_garment_ids) with ordinality as ids (garment_id, ord);

  return v_outfit_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Cota diária de chamadas de IA (usada pelas Edge Functions)
-- ---------------------------------------------------------------------------
create table private.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  count integer not null default 0,
  primary key (user_id, day)
);

-- Soma uma chamada ao dia (UTC) do usuário logado e diz se ainda está dentro do limite.
create or replace function public.consume_ai_quota(p_limit integer default 60)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_count integer;
begin
  if v_uid is null then
    return false;
  end if;

  insert into private.ai_usage as u (user_id, day, count)
  values (v_uid, (now() at time zone 'utc')::date, 1)
  on conflict (user_id, day) do update set count = u.count + 1
  returning u.count into v_count;

  return v_count <= least(greatest(p_limit, 1), 200);
end;
$$;

revoke execute on function public.consume_ai_quota(integer) from public, anon;
grant execute on function public.consume_ai_quota(integer) to authenticated;

-- ---------------------------------------------------------------------------
-- Fotos das peças (bucket privado; cada usuário usa a pasta "<user_id>/")
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('garment-photos', 'garment-photos', false, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy "Usuário lê as próprias fotos" on storage.objects
  for select to authenticated using (
    bucket_id = 'garment-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "Usuário envia as próprias fotos" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'garment-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "Usuário substitui as próprias fotos" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'garment-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'garment-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "Usuário exclui as próprias fotos" on storage.objects
  for delete to authenticated using (
    bucket_id = 'garment-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
