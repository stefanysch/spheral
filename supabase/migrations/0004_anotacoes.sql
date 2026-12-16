-- spheral · anotações do caderno
-- cada anotação pertence a um caderno (um por livro) e a uma pessoa.
-- esta migração só acrescenta uma tabela: não mexe em nada que já existe.

create table public.anotacoes (
  id uuid primary key default gen_random_uuid(),
  caderno_id uuid not null references public.cadernos (id) on delete cascade,
  dono uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo text not null,
  pagina integer not null,
  texto text not null,
  intensidade integer, -- opcional: vazia quando a pessoa não marca
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint tipo_possivel check (tipo in ('trecho', 'anotação', 'palavra nova')),
  constraint pagina_possivel check (pagina between 0 and 100000),
  constraint texto_curto check (char_length(texto) <= 5000),
  constraint texto_preenchido check (btrim(texto) <> ''),
  constraint intensidade_possivel check (intensidade between 1 and 5)
);

create index anotacoes_por_caderno on public.anotacoes (caderno_id, pagina, criado_em);

alter table public.anotacoes enable row level security;

revoke all on public.anotacoes from anon;
grant select, insert, update, delete on public.anotacoes to authenticated;

create policy anotacoes_leitura on public.anotacoes
  for select to authenticated
  using (dono = (select auth.uid()));

create policy anotacoes_exclusao on public.anotacoes
  for delete to authenticated
  using (dono = (select auth.uid()));

-- só dá para anotar no caderno de que se é dono, e com o próprio nome como dono
create policy anotacoes_criacao on public.anotacoes
  for insert to authenticated
  with check (
    dono = (select auth.uid())
    and exists (
      select 1 from public.cadernos c
      where c.id = caderno_id and c.dono = (select auth.uid())
    )
  );

create policy anotacoes_edicao on public.anotacoes
  for update to authenticated
  using (dono = (select auth.uid()))
  with check (
    dono = (select auth.uid())
    and exists (
      select 1 from public.cadernos c
      where c.id = caderno_id and c.dono = (select auth.uid())
    )
  );

create function public.marcar_anotacao_atualizada()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

create trigger anotacoes_atualizada
  before update on public.anotacoes
  for each row execute function public.marcar_anotacao_atualizada();

-- o cadastro é aberto: sem teto, uma conta poderia encher o banco
create function public.limitar_anotacoes_por_dono()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.anotacoes where dono = new.dono) >= 20000 then
    raise exception 'limite de anotações atingido' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger anotacoes_limite_por_dono
  before insert on public.anotacoes
  for each row execute function public.limitar_anotacoes_por_dono();
