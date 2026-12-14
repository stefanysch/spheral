-- spheral · limites de tamanho e de quantidade
-- o cadastro é aberto: sem limites, uma única conta poderia encher o banco.
-- esta migração só acrescenta regras: não apaga nada.

alter table public.livros
  add constraint titulo_curto check (char_length(titulo) <= 300),
  add constraint autoria_curta check (autoria is null or char_length(autoria) <= 300),
  add constraint total_de_paginas_possivel check (total_paginas <= 100000);

create function public.limitar_livros_por_dono()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.livros where dono = new.dono) >= 2000 then
    raise exception 'limite de livros atingido' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger livros_limite_por_dono
  before insert on public.livros
  for each row execute function public.limitar_livros_por_dono();
