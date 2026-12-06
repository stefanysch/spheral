-- spheral · livros e cadernos
-- cada pessoa só enxerga e mexe no que é dela (segurança por linha).
-- esta migração só acrescenta: não apaga nada que já exista.

create table public.livros (
  id uuid primary key default gen_random_uuid(),
  dono uuid not null default auth.uid() references auth.users (id) on delete cascade,
  titulo text not null check (length(btrim(titulo)) > 0),
  autoria text,
  total_paginas integer not null check (total_paginas > 0),
  pagina_atual integer not null default 0 check (pagina_atual >= 0),
  situacao text not null default 'quero ler'
    check (situacao in ('lendo', 'quero ler', 'lido', 'relendo', 'abandonei')),
  -- de 0 a 5, de meia em meia estrela (0, 0.5, 1, ... 5)
  nota numeric(2, 1) not null default 0
    check (nota between 0 and 5 and (nota * 2) = trunc(nota * 2)),
  favorito boolean not null default false,
  criado_em timestamptz not null default now(),
  constraint pagina_dentro_do_total check (pagina_atual <= total_paginas)
);

create index livros_dono_criado_em_idx on public.livros (dono, criado_em desc);

-- um caderno por livro, criado junto com ele
create table public.cadernos (
  id uuid primary key default gen_random_uuid(),
  livro_id uuid not null unique references public.livros (id) on delete cascade,
  dono uuid not null references auth.users (id) on delete cascade,
  criado_em timestamptz not null default now()
);

create function public.criar_caderno_do_livro()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.cadernos (livro_id, dono) values (new.id, new.dono);
  return new;
end;
$$;

create trigger livros_criam_caderno
  after insert on public.livros
  for each row execute function public.criar_caderno_do_livro();

-- segurança por linha
alter table public.livros enable row level security;
alter table public.cadernos enable row level security;

revoke all on public.livros, public.cadernos from anon;

create policy "livros: a dona vê os seus" on public.livros
  for select to authenticated using (dono = (select auth.uid()));
create policy "livros: a dona cria os seus" on public.livros
  for insert to authenticated with check (dono = (select auth.uid()));
create policy "livros: a dona muda os seus" on public.livros
  for update to authenticated
  using (dono = (select auth.uid())) with check (dono = (select auth.uid()));
create policy "livros: a dona apaga os seus" on public.livros
  for delete to authenticated using (dono = (select auth.uid()));

-- cadernos: só leitura pelo cliente. o gatilho cria e a exclusão do livro apaga em cascata.
create policy "cadernos: a dona vê os seus" on public.cadernos
  for select to authenticated using (dono = (select auth.uid()));
