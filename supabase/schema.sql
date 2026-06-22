-- Usuários (estende auth.users do Supabase)
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  name text,
  avatar_url text,
  created_at timestamptz default now()
);

-- Matérias
create table subjects (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade,
  name text not null,
  color text default '#534AB7',
  weekly_goal_hours int default 5,
  created_at timestamptz default now()
);

-- Sessões de estudo (Pomodoro)
create table study_sessions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade,
  subject_id uuid references subjects(id),
  duration_minutes int not null,
  started_at timestamptz default now(),
  notes text
);

-- Planos de estudo gerados pela IA
create table study_plans (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade,
  title text not null,
  exam_date date,
  plan_json jsonb not null,  -- cronograma gerado pela IA
  created_at timestamptz default now()
);

-- Flashcards
create table flashcards (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade,
  subject_id uuid references subjects(id),
  front text not null,
  back text not null,
  -- SM-2
  ease_factor float default 2.5,
  interval_days int default 1,
  repetitions int default 0,
  next_review date default now(),
  created_at timestamptz default now()
);

-- Resultados de quiz
create table quiz_results (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade,
  subject_id uuid references subjects(id),
  score int,
  total int,
  questions_json jsonb,
  created_at timestamptz default now()
);

-- RLS: cada usuário só vê seus próprios dados
alter table profiles enable row level security;
alter table subjects enable row level security;
alter table study_sessions enable row level security;
alter table study_plans enable row level security;
alter table flashcards enable row level security;
alter table quiz_results enable row level security;

create policy "users see own data" on profiles for all using (auth.uid() = id);
create policy "users see own data" on subjects for all using (auth.uid() = user_id);
create policy "users see own data" on study_sessions for all using (auth.uid() = user_id);
create policy "users see own data" on study_plans for all using (auth.uid() = user_id);
create policy "users see own data" on flashcards for all using (auth.uid() = user_id);
create policy "users see own data" on quiz_results for all using (auth.uid() = user_id);

-- Extensão: salas colaborativas (app/(app)/rooms)
-- Diferente das tabelas acima, salas e mensagens são compartilhadas entre
-- todos os usuários autenticados (não há isolamento por user_id).
create table rooms (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  created_by uuid references profiles(id) on delete cascade,
  created_at timestamptz default now()
);

create table room_messages (
  id uuid default gen_random_uuid() primary key,
  room_id uuid references rooms(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz default now()
);

alter table rooms enable row level security;
alter table room_messages enable row level security;

create policy "authenticated users read rooms" on rooms for select using (auth.role() = 'authenticated');
create policy "authenticated users create rooms" on rooms for insert with check (auth.uid() = created_by);

create policy "authenticated users read messages" on room_messages for select using (auth.role() = 'authenticated');
create policy "authenticated users send messages" on room_messages for insert with check (auth.uid() = user_id);

-- Trigger: cria o profile automaticamente após signup
create function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name)
  values (new.id, new.raw_user_meta_data->>'name');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
