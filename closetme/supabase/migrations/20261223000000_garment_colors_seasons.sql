-- Várias cores e estações por peça (ex.: blusa preta e branca, de verão e
-- meia-estação). As colunas color e season viram as listas colors e seasons;
-- as peças já cadastradas ficam com a cor e a estação que tinham.
-- As listas precisam bater com COLORS/SEASONS em src/constants e na Edge
-- Function analyze-garment.

alter table public.garments
  add column colors text[],
  add column seasons text[];

update public.garments
set colors = array[color], seasons = array[season];

alter table public.garments
  alter column colors set not null,
  alter column seasons set not null,
  add constraint garments_colors_check check (
    cardinality(colors) between 1 and 3
    and colors <@ array[
      'black', 'white', 'gray', 'beige', 'brown', 'red', 'orange',
      'yellow', 'green', 'blue', 'purple', 'pink'
    ]
  ),
  -- "Todo ano" já vale para todas as estações, então fica sozinho.
  add constraint garments_seasons_check check (
    cardinality(seasons) between 1 and 3
    and seasons <@ array['summer', 'winter', 'mid_season', 'all_year']
    and (not ('all_year' = any (seasons)) or cardinality(seasons) = 1)
  );

alter table public.garments
  drop column color,
  drop column season;

-- A permissão de editar era por coluna; as colunas novas entram na lista.
grant update (colors, seasons) on table public.garments to authenticated;
