-- After You の最初の設計。USDC の計算と順番の入れ替えは、必ずこの中の関数だけが行う。
-- USDC はすべてお試しで、本物のお金ではない。金額は100万分の1 USDC の整数で持つ（USDC の小数6桁に合わせる）
-- realm: 'demo' の USDC は本物の列で使えない（模擬の客を相手に稼げないようにする）
create schema private;

create table public.queues (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  realm text not null default 'real' check (realm in ('real', 'demo')),
  owner_id text not null,
  minutes_per_person int not null default 2 check (minutes_per_person between 1 and 30)
);

create table public.places (
  id uuid primary key default gen_random_uuid(),
  queue_id uuid not null references public.queues on delete cascade,
  user_id text,                       -- null は模擬の客
  slot bigint not null,               -- 小さいほど前。入れ替えは slot の交換
  status text not null default 'waiting' check (status in ('waiting', 'served', 'left')),
  thanks int check (thanks between 0 and 5000000),  -- この額でゆずる。null はゆずらない
  joined_at timestamptz not null default now(),
  unique (queue_id, slot) deferrable initially deferred
);
create unique index one_waiting_place on public.places (user_id) where status = 'waiting';

-- USDC の束。いつ手に入れたかを束ごとに残し、古い順に使う
create table public.usdc_lots (
  id uuid primary key default gen_random_uuid(),
  owner_id text,                      -- null は模擬の客
  realm text not null check (realm in ('real', 'demo')),
  -- 合計が増えるのは、アプリが渡す trial の束を作ったときだけ
  source text not null check (source in ('yielded', 'trial')),
  amount int not null check (amount > 0),
  amount_left int not null check (amount_left between 0 and amount),
  message_key text check (message_key in ('coffee', 'cheer')),  -- 未来の自分への、決まった一言
  earned_at timestamptz not null default now()
);
create index lots_fifo on public.usdc_lots (owner_id, realm, earned_at) where amount_left > 0;
create unique index one_trial_per_wallet on public.usdc_lots (owner_id, realm) where source = 'trial';

create table public.asks (            -- 「譲ってくれ」
  id uuid primary key default gen_random_uuid(),
  place_id uuid references public.places on delete cascade,  -- null は、条件を選んで頼んだもの（matches）
  user_id text not null,
  needed int not null check (needed between 0 and 5000000),
  share_token uuid not null unique default gen_random_uuid(),
  status text not null default 'open' check (status in ('open', 'done', 'closed')),
  created_at timestamptz not null default now()
);
create unique index one_open_ask on public.asks (place_id) where status = 'open';

create table public.contributions (   -- 頼みに集まった USDC
  id bigint generated always as identity primary key,
  ask_id uuid not null references public.asks on delete cascade,
  lot_id uuid not null references public.usdc_lots,
  giver_id text not null,
  kind text not null check (kind in ('past_self', 'trial', 'friend')),
  amount int not null check (amount > 0),
  created_at timestamptz not null default now()
);
create index contributions_by_ask on public.contributions (ask_id);
create index contributions_by_lot on public.contributions (lot_id);

create table public.swaps (
  ask_id uuid primary key references public.asks,
  asker_place_id uuid not null references public.places,
  yielder_place_id uuid not null references public.places,
  amount int not null,
  created_at timestamptz not null default now()
);

alter table public.queues enable row level security;
alter table public.places enable row level security;
alter table public.usdc_lots enable row level security;
alter table public.asks enable row level security;
alter table public.contributions enable row level security;
alter table public.swaps enable row level security;
-- 画面に見せてよい形は API 用の関数が作る。表を直接読ませるのは自分の分だけ
create policy lots_own on public.usdc_lots for select to authenticated using ((select auth.uid()) = owner_id);
grant select on public.usdc_lots to authenticated;

-- 古い束から p_want まで取り、頼みに付ける。取れた額を返す
create function private.take(p_ask uuid, p_giver text, p_realm text, p_kind text, p_source text, p_want int)
returns int language plpgsql set search_path = '' as $$
declare l record; n int; got int := 0;
begin
  for l in select * from public.usdc_lots
    where owner_id = p_giver and realm = p_realm and source = p_source and amount_left > 0
    order by earned_at, id for update
  loop
    exit when got >= p_want;
    n := least(l.amount_left, p_want - got);
    update public.usdc_lots set amount_left = amount_left - n where id = l.id;
    insert into public.contributions (ask_id, lot_id, giver_id, kind, amount) values (p_ask, l.id, p_giver, p_kind, n);
    got := got + n;
  end loop;
  return got;
end $$;

-- 集まった USDC のうち p_amount を、後から届いた順に元の束へ戻す。null なら全部戻す
create function private.give_back(p_ask uuid, p_amount bigint default null)
returns void language plpgsql set search_path = '' as $$
declare c record; n int; rest bigint := p_amount;
begin
  for c in select * from public.contributions where ask_id = p_ask order by id desc for update loop
    exit when rest <= 0;
    n := least(c.amount, rest);
    update public.usdc_lots set amount_left = amount_left + n where id = c.lot_id;
    if n = c.amount then delete from public.contributions where id = c.id;
    else update public.contributions set amount = amount - n where id = c.id; end if;
    rest := rest - n;
  end loop;
end $$;

-- ゆずった人に払う。全額を1つの束として貯め、その束を返す。お礼なしなら束は作らない
create function private.earn(p_owner text, p_realm text, p_amount int, p_message text default null)
returns uuid language sql set search_path = '' as $$
  insert into public.usdc_lots (owner_id, realm, source, amount, amount_left, message_key)
    select p_owner, p_realm, 'yielded', p_amount, p_amount, p_message where p_amount > 0 returning id
$$;

create function public.open_ask(p_place uuid, p_needed int)
returns uuid language plpgsql security definer set search_path = '' as $$
declare me text := (select auth.uid()); r text; a uuid;
begin
  select q.realm into r from public.places p join public.queues q on q.id = p.queue_id
    where p.id = p_place and p.user_id = me and p.status = 'waiting';
  if r is null then raise exception 'NOT_YOUR_PLACE'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me || r, 0));
  insert into public.asks (place_id, user_id, needed) values (p_place, me, p_needed) returning id into a;
  perform private.take(a, me, r, 'past_self', 'yielded', p_needed);
  return a;
end $$;

-- 遠くの友だちが USDC を送る。送れるのは自分がゆずって貯めた分だけ（お試しは送れない）。受け取れるのは1日 5.00 まで
create function public.gift_usdc(p_token uuid, p_amount int)
returns int language plpgsql security definer set search_path = '' as $$
declare me text := (select auth.uid()); a public.asks; r text; have int; today int; want int; got int;
begin
  if me is null then raise exception 'SIGN_IN_REQUIRED'; end if;
  if p_amount is null or p_amount < 1 then raise exception 'BAD_AMOUNT'; end if;
  select * into a from public.asks where share_token = p_token and status = 'open' for update;
  if a.id is null then raise exception 'ASK_CLOSED'; end if;
  if a.user_id = me then raise exception 'OWN_ASK'; end if;
  perform pg_advisory_xact_lock(hashtextextended('received' || a.user_id, 0));
  select q.realm into r from public.places p join public.queues q on q.id = p.queue_id where p.id = a.place_id;
  select coalesce(sum(amount), 0) into have from public.contributions where ask_id = a.id;
  select coalesce(sum(c.amount), 0) into today from public.contributions c join public.asks k on k.id = c.ask_id
    where k.user_id = a.user_id and c.kind = 'friend' and c.created_at > now() - interval '24 hours';
  want := least(p_amount, a.needed - have, 5000000 - today);
  if want < 1 then raise exception 'NOT_NEEDED'; end if;
  got := private.take(a.id, me, r, 'friend', 'yielded', want);
  if got = 0 then raise exception 'NO_USDC'; end if;
  return got;
end $$;

-- 入れ替え。列ごとに1件ずつ順に処理し、途中で失敗したら全部なかったことにする
create function private.swap(p_ask uuid, p_yielder uuid, p_message text default null)
returns int language plpgsql set search_path = '' as $$
declare a public.asks; x public.places; y public.places; q public.queues; have int; own uuid;
begin
  select k.* into q from public.queues k join public.places p on p.queue_id = k.id join public.asks s on s.place_id = p.id
    where s.id = p_ask for update of k;
  select * into a from public.asks where id = p_ask and status = 'open' for update;
  if a.id is null then raise exception 'ASK_CLOSED'; end if;
  select * into x from public.places where id = a.place_id and status = 'waiting' for update;
  select * into y from public.places where id = p_yielder and queue_id = q.id and status = 'waiting' for update;
  if x.id is null or y.id is null or y.slot >= x.slot then raise exception 'LINE_MOVED'; end if;
  if y.thanks is null then raise exception 'NOBODY_CAN_YIELD'; end if;
  -- ゆずる人が自分も頼んでいたら、その頼みは終わり
  select id into own from public.asks where place_id = y.id and status = 'open' for update;
  if own is not null then
    perform private.give_back(own);
    update public.asks set status = 'closed' where id = own;
  end if;
  select coalesce(sum(amount), 0) into have from public.contributions where ask_id = a.id;
  if have < y.thanks then raise exception 'NOT_ENOUGH_USDC'; end if;
  perform private.give_back(a.id, have - y.thanks);
  update public.places set slot = case id when x.id then y.slot else x.slot end where id in (x.id, y.id);
  perform private.earn(y.user_id, q.realm, y.thanks, p_message);
  insert into public.swaps (ask_id, asker_place_id, yielder_place_id, amount) values (a.id, x.id, y.id, y.thanks);
  update public.asks set status = 'done' where id = a.id;
  update public.places set thanks = null where id = y.id;
  return y.thanks;
end $$;

-- ゆずる本人が「いいよ」を押したときだけ動く
create function public.accept_ask(p_ask uuid, p_my_place uuid, p_message text default null)
returns int language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.places where id = p_my_place and user_id = (select auth.uid())) then
    raise exception 'NOT_YOUR_PLACE'; end if;
  return private.swap(p_ask, p_my_place, p_message);
end $$;

create function public.close_ask(p_ask uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.asks where id = p_ask and user_id = (select auth.uid()) and status = 'open'
    and place_id is not null for update;  -- マッチの取り消しは cancel_offer だけが行う
  if not found then raise exception 'ASK_CLOSED'; end if;
  perform private.give_back(p_ask);
  update public.asks set status = 'closed' where id = p_ask;
end $$;

revoke execute on all functions in schema public from public;
revoke execute on all functions in schema private from public;
grant execute on function public.open_ask, public.gift_usdc, public.accept_ask, public.close_ask to authenticated;
