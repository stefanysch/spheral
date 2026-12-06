-- spheral · permissões de uso das tabelas
-- o supabase não libera tabelas novas para quem está logada: é preciso dar a permissão.
-- a segurança por linha (migração 0001) continua decidindo QUAIS linhas cada pessoa vê.
-- quem não está logada (anon) segue sem nenhuma permissão.

grant select, insert, update, delete on public.livros to authenticated;
grant select on public.cadernos to authenticated;
