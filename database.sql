-- Run on the existing course demonstration project or a fresh demo project.
-- These two tables are separate from the original public.tasks.
begin;

create table if not exists public.extended_categories (
  id bigint generated always as identity primary key,
  name text not null unique check (char_length(btrim(name)) between 1 and 80)
);
create unique index if not exists extended_categories_normalized_name_idx
  on public.extended_categories (lower(btrim(name)));

create table if not exists public.extended_tasks (
  id bigint generated always as identity primary key,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  description text check (char_length(description) <= 2000),
  completed boolean not null default false,
  category_id bigint not null references public.extended_categories (id)
);
create index if not exists extended_tasks_category_idx
  on public.extended_tasks (category_id);

alter table public.extended_categories enable row level security;
alter table public.extended_tasks enable row level security;

revoke all on public.extended_categories, public.extended_tasks from anon, authenticated;
grant usage on schema public to anon;
grant select on public.extended_categories, public.extended_tasks to anon;
grant insert (name) on public.extended_categories to anon;
grant insert (title, description, completed, category_id) on public.extended_tasks to anon;
grant update (title, description, completed, category_id) on public.extended_tasks to anon;
grant delete on public.extended_tasks to anon;
grant usage on sequence public.extended_categories_id_seq, public.extended_tasks_id_seq to anon;

drop policy if exists extended_categories_read on public.extended_categories;
create policy extended_categories_read on public.extended_categories for select to anon using (true);
drop policy if exists extended_categories_add on public.extended_categories;
create policy extended_categories_add on public.extended_categories for insert to anon with check (true);
drop policy if exists extended_tasks_read on public.extended_tasks;
create policy extended_tasks_read on public.extended_tasks for select to anon using (true);
drop policy if exists extended_tasks_add on public.extended_tasks;
create policy extended_tasks_add on public.extended_tasks for insert to anon with check (true);
drop policy if exists extended_tasks_edit on public.extended_tasks;
create policy extended_tasks_edit on public.extended_tasks for update to anon using (true) with check (true);
drop policy if exists extended_tasks_remove on public.extended_tasks;
create policy extended_tasks_remove on public.extended_tasks for delete to anon using (true);

insert into public.extended_categories (name) values ('University'), ('Work'), ('Personal')
on conflict do nothing;

notify pgrst, 'reload schema';
commit;
