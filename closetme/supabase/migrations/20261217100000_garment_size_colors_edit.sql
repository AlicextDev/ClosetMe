-- Fase 2: tamanho da peça, mais cores e edição de peças.

-- Tamanho (opcional e livre: "P", "M", "42", "Único"...).
alter table public.garments
  add column size text check (size is null or char_length(btrim(size)) between 1 and 10);

-- Novas cores. A lista precisa bater com COLORS em src/constants
-- e na Edge Function analyze-garment.
alter table public.garments drop constraint garments_color_check;
alter table public.garments add constraint garments_color_check check (
  color in (
    'black', 'white', 'gray', 'beige', 'brown', 'red', 'orange',
    'yellow', 'green', 'blue', 'purple', 'pink'
  )
);

-- Edição: o usuário só pode alterar os atributos da peça,
-- nunca o dono, o id ou a data de criação. A política RLS de update já existe.
grant update (name, category, color, styles, season, size, photo_path)
  on table public.garments to authenticated;
