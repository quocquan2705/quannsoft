-- QuannSoft EduGame v1.0 — Supabase Postgres Schema, RLS & Anti-Cheat RPCs
-- Chạy toàn bộ file này trong Supabase Dashboard -> SQL Editor -> New Query -> Run.

create extension if not exists "pgcrypto";

-- 1. Bảng bộ câu hỏi
create table if not exists public.quizzes (
  id text primary key,
  title text not null,
  subject text not null default 'Tổng hợp',
  description text not null default '',
  teacher_token text not null default '',
  questions jsonb not null default '[]'::jsonb,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Bảng phòng chơi (Realtime tại lớp & Giao bài về nhà)
create table if not exists public.rooms (
  id text primary key,
  code varchar(6) not null unique,
  quiz_id text not null references public.quizzes(id) on delete cascade,
  quiz_title text not null,
  mode text not null check (mode in (
    'treasure', 'tower', 'race', 'tugofwar', 'millionaire', 'fishing',
    'farm', 'mountain', 'chef', 'balloon', 'stacker', 'starcatcher',
    'puzzle', 'dragonboat', 'balloonpop', 'library'
  )),
  session_type text not null check (session_type in ('live', 'homework')),
  status text not null default 'lobby' check (status in ('lobby', 'playing', 'paused', 'ended')),
  duration_sec int not null default 300,
  host_token text not null,
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_rooms_code on public.rooms(code);

-- 3. Bảng học sinh tham gia phòng
create table if not exists public.room_players (
  id text primary key,
  room_id text not null references public.rooms(id) on delete cascade,
  session_token text not null,
  name text not null,
  class_name text not null default '',
  score int not null default 0,
  correct_count int not null default 0,
  wrong_count int not null default 0,
  streak int not null default 0,
  is_kicked boolean not null default false,
  status text not null default 'active' check (status in ('active', 'finished')),
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(room_id, session_token)
);

create index if not exists idx_room_players_room on public.room_players(room_id);

-- 4. Bảng lịch sử trả lời (phục vụ thống kê top câu sai nhiều nhất & chống gửi trùng)
create table if not exists public.answer_logs (
  id text primary key,
  room_id text not null references public.rooms(id) on delete cascade,
  player_id text not null references public.room_players(id) on delete cascade,
  question_id text not null,
  selected_index int not null,
  is_correct boolean not null,
  points_delta int not null default 0,
  client_event_id text not null unique,
  created_at timestamptz not null default now()
);

create index if not exists idx_answer_logs_room on public.answer_logs(room_id);

-- Bật Row Level Security (RLS)
alter table public.quizzes enable row level security;
alter table public.rooms enable row level security;
alter table public.room_players enable row level security;
alter table public.answer_logs enable row level security;

-- Chính sách đọc/ghi an toàn cho lớp học (không lộ host_token, session_token; không cho sửa đề của giáo viên khác)
drop policy if exists "quizzes_select_all" on public.quizzes;
create policy "quizzes_select_all" on public.quizzes for select using (true);

drop policy if exists "quizzes_insert_all" on public.quizzes;
drop policy if exists "quizzes_update_all" on public.quizzes;

drop policy if exists "rooms_select_all" on public.rooms;
drop policy if exists "rooms_insert_all" on public.rooms;
create policy "rooms_insert_all" on public.rooms for insert with check (true);

drop policy if exists "room_players_select_all" on public.room_players;

drop policy if exists "answer_logs_select_all" on public.answer_logs;
create policy "answer_logs_select_all" on public.answer_logs for select using (true);

-- View công khai ẩn host_token & session_token khỏi client
create or replace view public.rooms_public as
select
  id, code, quiz_id, quiz_title, mode, session_type,
  status, duration_sec, started_at, ended_at, created_at
from public.rooms;

create or replace view public.room_players_public as
select
  id, room_id, name, class_name, score, correct_count,
  wrong_count, streak, is_kicked, status, joined_at, updated_at
from public.room_players;

grant select on public.rooms_public to anon, authenticated;
grant select on public.room_players_public to anon, authenticated;

-- Lưu / cập nhật bộ đề an toàn (kiểm tra teacher_token nếu bộ đề đã tồn tại)
create or replace function public.upsert_quiz(
  p_id text,
  p_title text,
  p_subject text,
  p_description text,
  p_teacher_token text,
  p_questions jsonb,
  p_is_sample boolean default false
)
returns void
language plpgsql
security definer
as $$
declare
  v_existing_token text;
begin
  select teacher_token into v_existing_token from public.quizzes where id = p_id;
  if not found then
    insert into public.quizzes (id, title, subject, description, teacher_token, questions, is_sample, updated_at)
    values (p_id, p_title, p_subject, p_description, p_teacher_token, p_questions, p_is_sample, now());
  elsif v_existing_token = '' or v_existing_token = p_teacher_token then
    update public.quizzes
    set
      title = p_title,
      subject = p_subject,
      description = p_description,
      questions = p_questions,
      is_sample = p_is_sample,
      updated_at = now()
    where id = p_id;
  end if;
end;
$$;

-- =====================================================================
-- RPC FUNCTIONS (SECURITY DEFINER) — Validate & chống gian lận cơ bản
-- =====================================================================

-- Học sinh vào phòng hoặc tự động kết nối lại bằng session_token
create or replace function public.join_room(
  p_code text,
  p_name text,
  p_class_name text,
  p_session_token text
)
returns public.room_players
language plpgsql
security definer
as $$
declare
  v_room public.rooms;
  v_player public.room_players;
begin
  select * into v_room from public.rooms where code = upper(trim(p_code)) limit 1;
  if not found then
    raise exception 'Không tìm thấy mã phòng %', p_code;
  end if;

  select * into v_player
  from public.room_players
  where room_id = v_room.id and session_token = p_session_token
  limit 1;

  if found then
    if v_player.is_kicked then
      raise exception 'Bạn đã bị giáo viên mời khỏi phòng này.';
    end if;
    return v_player;
  end if;

  if v_room.status = 'ended' then
    raise exception 'Phòng chơi đã kết thúc.';
  end if;

  insert into public.room_players (id, room_id, session_token, name, class_name)
  values (
    'pl_' || substr(md5(random()::text || clock_timestamp()::text), 1, 12),
    v_room.id,
    p_session_token,
    left(trim(p_name), 40),
    left(trim(coalesce(p_class_name, '')), 20)
  )
  returning * into v_player;

  return v_player;
end;
$$;

-- Giáo viên đổi trạng thái phòng (kiểm tra host_token)
create or replace function public.update_room_status(
  p_code text,
  p_status text,
  p_host_token text
)
returns public.rooms
language plpgsql
security definer
as $$
declare
  v_room public.rooms;
begin
  update public.rooms
  set
    status = p_status,
    started_at = case when p_status = 'playing' and started_at is null then now() else started_at end,
    ended_at = case when p_status = 'ended' then now() else ended_at end
  where code = upper(trim(p_code)) and host_token = p_host_token
  returning * into v_room;

  if not found then
    raise exception 'Không có quyền điều khiển phòng này.';
  end if;

  return v_room;
end;
$$;

-- Giáo viên kích học sinh khỏi phòng
create or replace function public.kick_player(
  p_code text,
  p_player_id text,
  p_host_token text
)
returns void
language plpgsql
security definer
as $$
declare
  v_room_id text;
begin
  select id into v_room_id from public.rooms where code = upper(trim(p_code)) and host_token = p_host_token;
  if not found then
    raise exception 'Không có quyền kích học sinh.';
  end if;

  update public.room_players
  set is_kicked = true, updated_at = now()
  where id = p_player_id and room_id = v_room_id;
end;
$$;

-- Học sinh nộp 1 câu trả lời (chấm server-side, chống gửi trùng bằng client_event_id)
create or replace function public.submit_game_answer(
  p_code text,
  p_player_id text,
  p_session_token text,
  p_question_id text,
  p_selected_index int,
  p_client_event_id text
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_room public.rooms;
  v_player public.room_players;
  v_quiz public.quizzes;
  v_q jsonb;
  v_correct_idx int;
  v_is_correct boolean;
  v_explanation text;
begin
  select * into v_room from public.rooms where code = upper(trim(p_code));
  if not found then raise exception 'Phòng không tồn tại.'; end if;
  if v_room.session_type = 'live' and v_room.status <> 'playing' then
    raise exception 'Phòng hiện chưa bắt đầu hoặc đang tạm dừng.';
  end if;

  select * into v_player from public.room_players
  where id = p_player_id and room_id = v_room.id and session_token = p_session_token and not is_kicked;
  if not found then raise exception 'Phiên học sinh không hợp lệ.'; end if;

  select * into v_quiz from public.quizzes where id = v_room.quiz_id;
  select elem into v_q
  from jsonb_array_elements(v_quiz.questions) elem
  where elem->>'id' = p_question_id
  limit 1;

  if v_q is null then raise exception 'Câu hỏi không hợp lệ.'; end if;

  v_correct_idx := (v_q->>'correctIndex')::int;
  v_is_correct := (p_selected_index = v_correct_idx);
  v_explanation := coalesce(v_q->>'explanation', '');

  insert into public.answer_logs (id, room_id, player_id, question_id, selected_index, is_correct, points_delta, client_event_id)
  values (
    'log_' || substr(md5(random()::text || clock_timestamp()::text), 1, 12),
    v_room.id,
    v_player.id,
    p_question_id,
    p_selected_index,
    v_is_correct,
    0,
    p_client_event_id
  )
  on conflict (client_event_id) do nothing;

  if found then
    update public.room_players
    set
      correct_count = correct_count + case when v_is_correct then 1 else 0 end,
      wrong_count = wrong_count + case when v_is_correct then 0 else 1 end,
      streak = case when v_is_correct then streak + 1 else 0 end,
      updated_at = now()
    where id = v_player.id
    returning * into v_player;
  end if;

  return jsonb_build_object(
    'isCorrect', v_is_correct,
    'correctIndex', v_correct_idx,
    'explanation', v_explanation,
    'player', to_jsonb(v_player)
  );
end;
$$;

-- Mở rương Đào Kho Báu (cập nhật điểm nguyên tử, giới hạn chống hack điểm)
create or replace function public.resolve_treasure_chest(
  p_code text,
  p_player_id text,
  p_session_token text,
  p_reward_type text,
  p_target_player_id text default null
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_room public.rooms;
  v_player public.room_players;
  v_target public.room_players;
  v_delta int := 0;
  v_swap_tmp int;
begin
  select * into v_room from public.rooms where code = upper(trim(p_code));
  if not found then raise exception 'Phòng không tồn tại.'; end if;

  select * into v_player from public.room_players
  where id = p_player_id and room_id = v_room.id and session_token = p_session_token and not is_kicked;
  if not found then raise exception 'Phiên học sinh không hợp lệ.'; end if;

  if p_reward_type = 'gold' then
    v_delta := 100 + floor(random() * 5)::int * 50; -- 100..300
    update public.room_players set score = score + v_delta, updated_at = now()
    where id = v_player.id returning * into v_player;

  elsif p_reward_type = 'double' then
    v_delta := greatest(200, least(v_player.score, 600));
    update public.room_players set score = score + v_delta, updated_at = now()
    where id = v_player.id returning * into v_player;

  elsif p_reward_type = 'rare' then
    v_delta := 500;
    update public.room_players set score = score + v_delta, updated_at = now()
    where id = v_player.id returning * into v_player;

  elsif p_reward_type = 'steal' and p_target_player_id is not null then
    select * into v_target from public.room_players
    where id = p_target_player_id and room_id = v_room.id and not is_kicked and id <> v_player.id;
    if found then
      v_delta := greatest(50, least(floor(v_target.score * 0.2)::int, v_target.score));
      update public.room_players set score = greatest(0, score - v_delta), updated_at = now()
      where id = v_target.id returning * into v_target;
      update public.room_players set score = score + v_delta, updated_at = now()
      where id = v_player.id returning * into v_player;
    else
      v_delta := 150;
      update public.room_players set score = score + v_delta, updated_at = now()
      where id = v_player.id returning * into v_player;
    end if;

  elsif p_reward_type = 'swap' and p_target_player_id is not null then
    select * into v_target from public.room_players
    where id = p_target_player_id and room_id = v_room.id and not is_kicked and id <> v_player.id;
    if found then
      v_swap_tmp := v_player.score;
      v_delta := v_target.score - v_player.score;
      update public.room_players set score = v_target.score, updated_at = now()
      where id = v_player.id returning * into v_player;
      update public.room_players set score = v_swap_tmp, updated_at = now()
      where id = v_target.id returning * into v_target;
    end if;
  end if;

  return jsonb_build_object(
    'pointsDelta', v_delta,
    'player', to_jsonb(v_player),
    'targetPlayer', case when v_target.id is not null then to_jsonb(v_target) else null end
  );
end;
$$;

-- Cộng điểm tổng quát cho các chế độ (Đua Phi Thuyền, Kéo Co, Câu Cá — giới hạn 0..600/lượt)
create or replace function public.award_game_points(
  p_code text,
  p_player_id text,
  p_session_token text,
  p_delta int
)
returns public.room_players
language plpgsql
security definer
as $$
declare
  v_room public.rooms;
  v_player public.room_players;
  v_safe int;
begin
  select * into v_room from public.rooms where code = upper(trim(p_code));
  if not found then raise exception 'Phòng không tồn tại.'; end if;

  v_safe := greatest(0, least(p_delta, 600));
  update public.room_players
  set score = score + v_safe, updated_at = now()
  where id = p_player_id and room_id = v_room.id and session_token = p_session_token and not is_kicked
  returning * into v_player;

  if not found then raise exception 'Phiên học sinh không hợp lệ.'; end if;
  return v_player;
end;
$$;

-- Cấp quyền cho role anon / authenticated (bắt buộc với khóa sb_publishable_...)
grant usage on schema public to anon, authenticated;
grant select, insert, update on public.quizzes to anon, authenticated;
grant select, insert on public.rooms to anon, authenticated;
grant select on public.room_players to anon, authenticated;
grant select on public.answer_logs to anon, authenticated;
grant execute on function public.join_room(text, text, text, text) to anon, authenticated;
grant execute on function public.update_room_status(text, text, text) to anon, authenticated;
grant execute on function public.kick_player(text, text, text) to anon, authenticated;
grant execute on function public.submit_game_answer(text, text, text, text, int, text) to anon, authenticated;
grant execute on function public.resolve_treasure_chest(text, text, text, text, text) to anon, authenticated;
grant execute on function public.award_game_points(text, text, text, int) to anon, authenticated;
grant execute on function public.submit_homework_finish(text, text, text, int) to anon, authenticated;

-- Nộp kết quả bài tập về nhà (Thủ Thành Tri Thức / Chơi cá nhân)
create or replace function public.submit_homework_finish(
  p_code text,
  p_player_id text,
  p_session_token text,
  p_score int
)
returns public.room_players
language plpgsql
security definer
as $$
declare
  v_room public.rooms;
  v_player public.room_players;
begin
  select * into v_room from public.rooms where code = upper(trim(p_code));
  if not found then raise exception 'Phòng không tồn tại.'; end if;

  update public.room_players
  set
    score = greatest(score, least(p_score, 50000)),
    status = 'finished',
    updated_at = now()
  where id = p_player_id and room_id = v_room.id and session_token = p_session_token and not is_kicked
  returning * into v_player;

  if not found then raise exception 'Phiên học sinh không hợp lệ.'; end if;
  return v_player;
end;
$$;

-- Cấp quyền cho role anon / authenticated (bắt buộc với khóa sb_publishable_...)
grant usage on schema public to anon, authenticated;
grant select, insert, update on public.quizzes to anon, authenticated;
grant select, insert on public.rooms to anon, authenticated;
grant select on public.room_players to anon, authenticated;
grant select on public.answer_logs to anon, authenticated;
grant execute on function public.join_room(text, text, text, text) to anon, authenticated;
grant execute on function public.update_room_status(text, text, text) to anon, authenticated;
grant execute on function public.kick_player(text, text, text) to anon, authenticated;
grant execute on function public.submit_game_answer(text, text, text, text, int, text) to anon, authenticated;
grant execute on function public.resolve_treasure_chest(text, text, text, text, text) to anon, authenticated;
grant execute on function public.award_game_points(text, text, text, int) to anon, authenticated;
grant execute on function public.submit_homework_finish(text, text, text, int) to anon, authenticated;
