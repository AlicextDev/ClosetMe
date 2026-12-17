-- Fase 3: preferências pessoais (RF14) e ocasiões personalizadas (RF19).

-- ---------------------------------------------------------------------------
-- Preferências pessoais (uma linha por usuário)
-- ---------------------------------------------------------------------------
create table public.user_preferences (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  favorite_styles text[] not null default '{}' check (
    favorite_styles <@ array['casual', 'elegant', 'sporty', 'minimalist', 'creative']
  ),
  favorite_colors text[] not null default '{}' check (
    favorite_colors <@ array['black', 'white', 'gray', 'beige', 'brown', 'red', 'orange',
                             'yellow', 'green', 'blue', 'purple', 'pink']
  ),
  avoided_colors text[] not null default '{}' check (
    avoided_colors <@ array['black', 'white', 'gray', 'beige', 'brown', 'red', 'orange',
                            'yellow', 'green', 'blue', 'purple', 'pink']
  ),
  -- Recebe o aviso dos looks da semana (RF25).
  weekly_suggestions boolean not null default true,
  updated_at timestamptz not null default now(),
  -- Uma cor não pode ser favorita e evitada ao mesmo tempo.
  constraint user_preferences_colors_disjoint check (not (favorite_colors && avoided_colors))
);

alter table public.user_preferences enable row level security;

create policy "Usuário lê as próprias preferências" on public.user_preferences
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Usuário cria as próprias preferências" on public.user_preferences
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Usuário edita as próprias preferências" on public.user_preferences
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert on table public.user_preferences to authenticated;
grant update (favorite_styles, favorite_colors, avoided_colors, weekly_suggestions, updated_at)
  on table public.user_preferences to authenticated;

-- ---------------------------------------------------------------------------
-- Ocasiões personalizadas
-- ---------------------------------------------------------------------------
create table public.custom_occasions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  -- Estilos que combinam com a ocasião; orientam a recomendação.
  styles text[] not null check (
    cardinality(styles) between 1 and 5
    and styles <@ array['casual', 'elegant', 'sporty', 'minimalist', 'creative']
  ),
  created_at timestamptz not null default now()
);

create unique index custom_occasions_user_name_idx
  on public.custom_occasions (user_id, lower(btrim(name)));

alter table public.custom_occasions enable row level security;

create policy "Usuário lê as próprias ocasiões" on public.custom_occasions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Usuário cria as próprias ocasiões" on public.custom_occasions
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Usuário edita as próprias ocasiões" on public.custom_occasions
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Usuário exclui as próprias ocasiões" on public.custom_occasions
  for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, delete on table public.custom_occasions to authenticated;
grant update (name, styles) on table public.custom_occasions to authenticated;

-- Limite de 20 ocasiões por usuário.
create or replace function private.limit_custom_occasions()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if (select count(*) from public.custom_occasions where user_id = new.user_id) >= 20 then
    raise exception 'Limite de 20 ocasiões personalizadas atingido.' using errcode = '23514';
  end if;
  return new;
end;
$$;

grant execute on function private.limit_custom_occasions() to authenticated;

create trigger custom_occasions_limit
  before insert on public.custom_occasions
  for each row execute function private.limit_custom_occasions();

-- ---------------------------------------------------------------------------
-- Looks salvos podem usar uma ocasião personalizada.
-- O nome fica guardado no look, para ele continuar legível se a ocasião for apagada.
-- ---------------------------------------------------------------------------
alter table public.outfits
  add column custom_occasion_id uuid references public.custom_occasions (id) on delete set null,
  add column occasion_name text;

alter table public.outfits drop constraint outfits_occasion_check;
alter table public.outfits add constraint outfits_occasion_check check (
  (occasion in ('work', 'leisure', 'study') and custom_occasion_id is null and occasion_name is null)
  or (occasion = 'custom' and occasion_name is not null
      and char_length(btrim(occasion_name)) between 1 and 40)
);

create index outfits_custom_occasion_idx on public.outfits (custom_occasion_id);

-- Só aceita ocasião personalizada do próprio usuário.
drop policy "Usuário cria os próprios looks" on public.outfits;
create policy "Usuário cria os próprios looks" on public.outfits
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and (
      custom_occasion_id is null
      or exists (
        select 1 from public.custom_occasions c
        where c.id = custom_occasion_id and c.user_id = (select auth.uid())
      )
    )
  );

-- save_outfit ganha a ocasião personalizada (opcional).
drop function public.save_outfit(text, text, uuid[]);

create or replace function public.save_outfit(
  p_occasion text,
  p_style text,
  p_garment_ids uuid[],
  p_custom_occasion_id uuid default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_outfit_id uuid;
  v_occasion_name text;
begin
  if p_garment_ids is null or cardinality(p_garment_ids) not between 1 and 10 then
    raise exception 'Um look precisa ter entre 1 e 10 peças.' using errcode = '22023';
  end if;

  if p_custom_occasion_id is not null then
    -- RLS garante que só a ocasião do próprio usuário é encontrada.
    select c.name into v_occasion_name
    from public.custom_occasions c
    where c.id = p_custom_occasion_id;

    if v_occasion_name is null then
      raise exception 'Ocasião personalizada não encontrada.' using errcode = '22023';
    end if;
    p_occasion := 'custom';
  end if;

  insert into public.outfits (occasion, style, custom_occasion_id, occasion_name)
  values (p_occasion, p_style, p_custom_occasion_id, v_occasion_name)
  returning id into v_outfit_id;

  insert into public.outfit_garments (outfit_id, garment_id, position)
  select v_outfit_id, ids.garment_id, (ids.ord - 1)::smallint
  from unnest(p_garment_ids) with ordinality as ids (garment_id, ord);

  return v_outfit_id;
end;
$$;

revoke execute on function public.save_outfit(text, text, uuid[], uuid) from public, anon;
grant execute on function public.save_outfit(text, text, uuid[], uuid) to authenticated;
