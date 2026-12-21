-- Provador virtual só manual: sai o modo com IA (IDM-VTON), que só vestia
-- peças de cima. A pessoa monta o look sobre a própria foto, no celular,
-- então não há mais foto enviada, autorização de uso da imagem nem cota.

drop function if exists public.consume_try_on_quota(integer);
drop table if exists private.try_on_usage;

-- A autorização só existia para enviar a foto à IA.
alter table public.user_preferences drop column if exists try_on_consent_at;
