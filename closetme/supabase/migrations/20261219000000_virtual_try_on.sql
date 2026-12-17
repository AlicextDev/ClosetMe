-- Fase 5: provador virtual (RF20–RF24) com consentimento (RNF14).
-- A foto pessoal NÃO é guardada: vai do app para a Edge Function, é usada só
-- para gerar o resultado e descartada. O banco guarda apenas o consentimento
-- e a contagem de uso.

-- Quando o usuário autorizou o uso da própria imagem (null = não autorizou).
alter table public.user_preferences
  add column try_on_consent_at timestamptz;

grant update (try_on_consent_at) on table public.user_preferences to authenticated;

-- Cota diária do provador com IA (cada geração usa GPU gratuita e limitada).
create table private.try_on_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  count integer not null default 0,
  primary key (user_id, day)
);

create or replace function public.consume_try_on_quota(p_limit integer default 5)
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

  insert into private.try_on_usage as u (user_id, day, count)
  values (v_uid, (now() at time zone 'utc')::date, 1)
  on conflict (user_id, day) do update set count = u.count + 1
  returning u.count into v_count;

  return v_count <= least(greatest(p_limit, 1), 20);
end;
$$;

revoke execute on function public.consume_try_on_quota(integer) from public, anon;
grant execute on function public.consume_try_on_quota(integer) to authenticated;

-- Correção da fase 3: o upsert do supabase-js (INSERT ... ON CONFLICT DO UPDATE)
-- coloca user_id no SET e exige permissão de update nessa coluna; sem isso,
-- salvar preferências e o consentimento falhava com "permission denied".
-- Continua seguro: a política RLS (with check auth.uid() = user_id) impede
-- trocar o dono da linha.
grant update (user_id) on table public.user_preferences to authenticated;
