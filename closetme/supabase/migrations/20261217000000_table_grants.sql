-- Permissões explícitas nas tabelas para usuários logados.
-- Projetos novos do Supabase podem não expor tabelas novas automaticamente;
-- sem estes GRANTs o app recebe "permission denied" mesmo com RLS correto.
-- Quem acessa cada linha continua sendo decidido pelas políticas RLS.
-- Usuários não logados (anon) ficam sem acesso de propósito.

grant select, insert, delete on table public.garments to authenticated;
grant select, insert, delete on table public.outfits to authenticated;
grant select, insert, delete on table public.outfit_garments to authenticated;

grant execute on function public.garment_deletion_impact(uuid) to authenticated;
grant execute on function public.delete_garment(uuid) to authenticated;
grant execute on function public.save_outfit(text, text, uuid[]) to authenticated;
