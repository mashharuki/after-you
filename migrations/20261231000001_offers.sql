-- 待てる人が条件を出し、急ぐ人が場所で探して選ぶ。
-- アプリは本物の列に誰が並んでいるかを知らないので、列（queues）は作らず、2人の約束とお礼だけを持つ

-- 探せる場所。座標は Wikipedia 日本語版の各記事（2026-12-31 に確認）を小数3桁に丸めた
create table public.spots (
  key text primary key,
  name_ja text not null,
  name_en text not null,
  aliases text not null,
  lat double precision not null,
  lng double precision not null,
  search text not null generated always as (replace(lower(name_ja || '|' || name_en || '|' || aliases), ' ', '')) stored
);
insert into public.spots (key, name_ja, name_en, aliases, lat, lng) values
  ('tokyo', '東京駅', 'Tokyo Station', 'とうきょうえき', 35.681, 139.767),
  ('shinjuku', '新宿駅', 'Shinjuku Station', 'しんじゅくえき', 35.691, 139.700),
  ('shibuya', '渋谷駅', 'Shibuya Station', 'しぶやえき', 35.659, 139.701),
  ('ikebukuro', '池袋駅', 'Ikebukuro Station', 'いけぶくろえき', 35.730, 139.711),
  ('shinagawa', '品川駅', 'Shinagawa Station', 'しながわえき', 35.628, 139.739),
  ('ueno', '上野駅', 'Ueno Station', 'うえのえき', 35.714, 139.777),
  ('akihabara', '秋葉原駅', 'Akihabara Station', 'あきはばらえき', 35.698, 139.773),
  ('yokohama', '横浜駅', 'Yokohama Station', 'よこはまえき', 35.466, 139.623),
  ('nagoya', '名古屋駅', 'Nagoya Station', 'なごやえき', 35.171, 136.882),
  ('kyoto', '京都駅', 'Kyoto Station', 'きょうとえき', 34.985, 135.758),
  ('shin_osaka', '新大阪駅', 'Shin-Osaka Station', 'しんおおさかえき', 34.733, 135.500),
  ('osaka', '大阪駅', 'Osaka Station', 'おおさかえき|梅田|うめだ|Umeda', 34.702, 135.495),
  ('hakata', '博多駅', 'Hakata Station', 'はかたえき|福岡|ふくおか|Fukuoka', 33.590, 130.421),
  ('sapporo', '札幌駅', 'Sapporo Station', 'さっぽろえき', 43.069, 141.351),
  ('sendai', '仙台駅', 'Sendai Station', 'せんだいえき', 38.260, 140.882),
  ('haneda', '羽田空港', 'Haneda Airport', 'はねだくうこう|東京国際空港', 35.553, 139.781),
  ('narita', '成田空港', 'Narita Airport', 'なりたくうこう|成田国際空港', 35.765, 140.388),
  ('ueno_zoo', '上野動物園', 'Ueno Zoo', 'うえのどうぶつえん', 35.718, 139.771),
  ('tokyo_tower', '東京タワー', 'Tokyo Tower', 'とうきょうたわー', 35.659, 139.746),
  ('skytree', '東京スカイツリー', 'Tokyo Skytree', 'とうきょうすかいつりー', 35.710, 139.811),
  ('tokyo_dome', '東京ドーム', 'Tokyo Dome', 'とうきょうどーむ', 35.706, 139.752),
  ('disneyland', '東京ディズニーランド', 'Tokyo Disneyland', 'とうきょうでぃずにーらんど', 35.633, 139.881),
  ('usj', 'ユニバーサル・スタジオ・ジャパン', 'Universal Studios Japan', 'ゆにばーさるすたじおじゃぱん|ユニバーサルスタジオジャパン|usj', 34.665, 135.433),
  ('makuhari', '幕張メッセ', 'Makuhari Messe', 'まくはりめっせ', 35.648, 140.035);

create table public.offers (           -- 「この条件なら待てます」
  id uuid primary key default gen_random_uuid(),
  user_id text,                        -- null は模擬の人
  visitor_id text,                     -- 模擬の条件を見せる、ただ1人の相手。本物の条件では null
  sample_no int,
  spot_key text not null references public.spots,
  kind text not null check (kind in ('platform', 'counter', 'facility')),
  -- 自分で書けるのはここだけ。お金の話と連絡先は受け取らない（contract の LineText と同じ）
  line text not null check (char_length(btrim(line)) between 1 and 40
    and line !~ '[@＠¥￥$＄€]|[uU][sS][dD]|://|[0-9０-９]{5}|[0-9０-９](?:[-‐-―−－ー.．・()（） 　]*[0-9０-９]){8}|[0-9０-９万千百][ 　]*円'),
  minutes_sooner int not null check (minutes_sooner between 1 and 60),
  thanks int not null check (thanks between 0 and 5000000 and thanks % 100000 = 0),  -- 0 は「お礼なしでいいよ」
  until timestamptz not null,
  meet text not null check (meet in ('line_front', 'line_end', 'entrance', 'staff')),
  wear text not null check (wear in ('red_top', 'blue_top', 'black_top', 'white_top', 'hat', 'yellow_bag')),
  word text not null check (word in ('penguin', 'melon', 'lighthouse', 'sunflower', 'umbrella', 'pancake')),
  status text not null default 'open' check (status in ('open', 'matched', 'done', 'closed')),
  created_at timestamptz not null default now(),
  check ((user_id is null) = (visitor_id is not null)),
  unique (visitor_id, sample_no)
);
create unique index one_live_offer on public.offers (user_id) where status in ('open', 'matched');
create index offers_open on public.offers (spot_key, until) where status = 'open';

-- 選ばれた条件と、頼んだ人の目印。頼みの本体と集まった USDC は asks と contributions に入る
create table public.matches (
  ask_id uuid primary key references public.asks on delete cascade,
  offer_id uuid not null references public.offers,
  wear text not null check (wear in ('red_top', 'blue_top', 'black_top', 'white_top', 'hat', 'yellow_bag')),
  word text not null check (word in ('penguin', 'melon', 'lighthouse', 'sunflower', 'umbrella', 'pancake')),
  hurrier_met boolean not null default false,
  yielder_met boolean not null default false,
  lot_id uuid references public.usdc_lots  -- 届いたお礼。ゆずった人が、あとから一言を付ける
);
create index matches_by_offer on public.matches (offer_id);

alter table public.spots enable row level security;
alter table public.offers enable row level security;
alter table public.matches enable row level security;

-- お試しの 1.00 USDC を、財布ごとに一度だけ渡す
create function private.welcome(p_me text)
returns void language sql set search_path = '' as $$
  insert into public.usdc_lots (owner_id, realm, source, amount, amount_left)
    select p_me, realm, 'trial', 1000000, 1000000 from unnest(array['demo', 'real']) realm
    on conflict (owner_id, realm) where source = 'trial' do nothing
$$;

create function private.realm_of(p_offer public.offers)
returns text language sql immutable set search_path = '' as $$
  select case when p_offer.visitor_id is null then 'real' else 'demo' end
$$;

-- だれに見せてもよい条件の形。目印と会う場所は含めない
create function private.offer_card(o public.offers)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('offerId', o.id, 'kind', o.kind, 'line', o.line, 'minutesSooner', o.minutes_sooner,
    'thanks', o.thanks, 'until', o.until, 'simulated', o.visitor_id is not null,
    'spot', jsonb_build_object('ja', s.name_ja, 'en', s.name_en, 'lat', s.lat, 'lng', s.lng))
  from public.spots s where s.key = o.spot_key
$$;

-- 頼む前に、だれがいくら払うかを見せる。ask_offer が押さえる順（ゆずって貯めた分を古い順、お試しは最後）と同じ
create function private.price(p_me text, o public.offers)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('missing', o.thanks - coalesce(sum(pays), 0), 'helpers', coalesce(jsonb_agg(
    private.helper(case (lot).source when 'yielded' then 'past_self' else 'trial' end, pays, lot) order by rank), '[]'))
  from (select l as lot, w.rank, least(l.amount_left, o.thanks - w.before) as pays
    from (select id, row_number() over fifo as rank,
        coalesce(sum(amount_left) over (fifo rows between unbounded preceding and 1 preceding), 0) as before
      from public.usdc_lots where owner_id = p_me and realm = private.realm_of(o) and amount_left > 0
      window fifo as (order by source = 'trial', earned_at, id)) w join public.usdc_lots l on l.id = w.id
    where w.before < o.thanks) y
$$;

-- お礼をもらう側は、いつでも取り消せる。払う側は、どちらかが「会えた」を押したら1人では取り消せない。
-- 相手がいなくなっても押さえた分が戻るように、マッチから1日たてば取り消せる
create function private.cancellable(p_me text, m public.matches)
returns boolean language sql stable set search_path = '' as $$
  select a.user_id <> p_me or not (m.hurrier_met or m.yielder_met) or a.created_at < now() - interval '1 day'
  from public.asks a where a.id = m.ask_id
$$;

-- 本人から見た約束。目印は、マッチしている間だけ見せる
create function private.deal(p_me text)
returns jsonb language sql stable set search_path = '' as $$
  with mine as (
    select 'yielder' as role, o.id as offer_id, a.id as ask_id, o.created_at as at,
      case o.status when 'open' then case when o.until > now() then 'waiting' else 'expired' end
        when 'closed' then 'cancelled' else o.status end as status
    from public.offers o left join (public.matches m join public.asks a on a.id = m.ask_id and a.status = 'open') on m.offer_id = o.id
    where o.user_id = p_me
    union all
    select 'hurrier', m.offer_id, a.id, a.created_at,
      case a.status when 'open' then 'matched' when 'closed' then 'cancelled' else a.status end
    from public.asks a join public.matches m on m.ask_id = a.id where a.user_id = p_me
  )
  select jsonb_build_object('role', d.role, 'status', d.status, 'offer', private.offer_card(o),
    'wallet', private.wallet(p_me, private.realm_of(o)),
    'message', (select l.message_key from public.matches m join public.usdc_lots l on l.id = m.lot_id
      where m.offer_id = o.id and l.owner_id = p_me),
    'match', case when d.status = 'matched' then (
      select jsonb_build_object('matchId', m.ask_id, 'meet', o.meet, 'cancellable', private.cancellable(p_me, m),
        'mine', case d.role when 'hurrier' then h.signs else y.signs end,
        'partner', case d.role when 'hurrier' then y.signs else h.signs end,
        'met', case d.role when 'hurrier' then jsonb_build_object('me', m.hurrier_met, 'partner', m.yielder_met)
          else jsonb_build_object('me', m.yielder_met, 'partner', m.hurrier_met) end)
      from public.matches m,
        lateral (select jsonb_build_object('wear', m.wear, 'word', m.word) as signs) h,
        lateral (select jsonb_build_object('wear', o.wear, 'word', o.word) as signs) y
      where m.ask_id = d.ask_id) end)
  from mine d join public.offers o on o.id = d.offer_id
  order by d.status in ('waiting', 'matched') desc, d.at desc limit 1
$$;

-- 約束は1人1つまで。同時に押されても守れるように、本人に鍵をかけてから見る
create function private.start_deal(p_me text)
returns void language plpgsql set search_path = '' as $$
begin
  if p_me is null then raise exception 'SIGN_IN_REQUIRED'; end if;
  perform pg_advisory_xact_lock(hashtextextended('deal' || p_me, 0));
  perform private.welcome(p_me);
  update public.offers set status = 'closed' where user_id = p_me and status = 'open' and until <= now();
  if private.deal(p_me)->>'status' in ('waiting', 'matched') then raise exception 'DEAL_IN_PROGRESS'; end if;
end $$;

create function public.list_spots()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_agg(jsonb_build_object('key', key, 'ja', name_ja, 'en', name_en) order by name_en) from public.spots
$$;

create function public.post_offer(p_spot text, p_kind text, p_line text, p_sooner int, p_thanks int, p_stay int,
  p_meet text, p_wear text, p_word text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := (select auth.uid());
begin
  perform private.start_deal(me);
  if p_stay is null or p_stay not between 5 and 180 or not exists (select 1 from public.spots where key = p_spot) then
    raise exception 'BAD_REQUEST'; end if;
  insert into public.offers (user_id, spot_key, kind, line, minutes_sooner, thanks, until, meet, wear, word)
    values (me, p_spot, p_kind, btrim(p_line), p_sooner, p_thanks, now() + make_interval(mins => p_stay), p_meet, p_wear, p_word);
  return private.deal(me);
end $$;

-- 1人で開いても流れを試せるように、その人だけに見える模擬の条件を置く。使い終わったものは出し直し、数は増やさない
create function private.stock_samples(p_me text)
returns void language sql set search_path = '' as $$
  insert into public.offers as o (visitor_id, sample_no, spot_key, kind, line, minutes_sooner, thanks, until, meet, wear, word)
  select p_me, n, spot, kind, line, sooner, thanks, now() + make_interval(mins => stay), meet, wear, word from (values
    (1, 'tokyo', 'platform', '3号車の列 / Car 3', 8, 500000, 25, 'line_end', 'red_top', 'penguin'),
    (2, 'tokyo', 'counter', 'おみやげのレジ / Gift shop', 5, 0, 40, 'entrance', 'hat', 'melon'),
    (3, 'shinjuku', 'platform', '7号車の列 / Car 7', 6, 300000, 20, 'line_front', 'yellow_bag', 'lighthouse'),
    (4, 'shibuya', 'counter', 'パン屋のレジ / Bakery', 10, 200000, 30, 'staff', 'white_top', 'pancake'),
    (5, 'ueno_zoo', 'facility', '入園ゲート / Entrance gate', 20, 1500000, 60, 'entrance', 'blue_top', 'umbrella'),
    (6, 'skytree', 'facility', '展望台の受付 / Observation deck', 15, 1000000, 45, 'staff', 'black_top', 'sunflower')
  ) s (n, spot, kind, line, sooner, thanks, stay, meet, wear, word)
  on conflict (visitor_id, sample_no) do update set status = 'open', until = excluded.until
    where o.status in ('done', 'closed') or (o.status = 'open' and o.until <= now())
$$;

create function public.find_offers(p_query text, p_kind text default null, p_free boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := (select auth.uid()); q text;
begin
  if me is null then raise exception 'SIGN_IN_REQUIRED'; end if;
  perform private.welcome(me);
  perform private.leave_story(me);  -- 物語の途中で来ても、貯めた分を使えるようにする
  perform private.stock_samples(me);
  q := regexp_replace(lower(normalize(coalesce(p_query, ''), NFKC)), '\s', '', 'g');
  return jsonb_build_object('offers', (
    select coalesce(jsonb_agg(x.card order by x.minutes_sooner desc, x.until, x.id), '[]') from (
      select o.id, o.minutes_sooner, o.until, private.offer_card(o) || jsonb_build_object('pay', private.price(me, o)) as card
      from public.offers o join public.spots s on s.key = o.spot_key
      where o.status = 'open' and o.until > now() and o.user_id is distinct from me
        and (o.visitor_id is null or o.visitor_id = me)
        and (p_kind is null or o.kind = p_kind) and (o.thanks = 0 or not p_free) and strpos(s.search, q) > 0
      order by o.minutes_sooner desc, o.until, o.id limit 50) x));
end $$;

-- 条件を選ぶ。条件を出した時点で「いいよ」と言っているので、ここでマッチする。お礼は押さえるだけで、まだ渡さない
create function public.ask_offer(p_offer uuid, p_wear text, p_word text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := (select auth.uid()); o public.offers; r text; a uuid; got int;
begin
  perform private.start_deal(me);
  perform private.leave_story(me);
  select * into o from public.offers where id = p_offer and status = 'open' and until > now()
    and user_id is distinct from me and (visitor_id is null or visitor_id = me) for update;
  if o.id is null then raise exception 'OFFER_GONE'; end if;
  r := private.realm_of(o);
  perform pg_advisory_xact_lock(hashtextextended(me || r, 0));
  insert into public.asks (user_id, needed) values (me, o.thanks) returning id into a;
  insert into public.matches (ask_id, offer_id, wear, word) values (a, o.id, p_wear, p_word);
  got := private.take(a, me, r, 'past_self', 'yielded', o.thanks);
  got := got + private.take(a, me, r, 'trial', 'trial', o.thanks - got);  -- 先に使うと、過去の自分が出てこない
  if got < o.thanks then raise exception 'NOT_ENOUGH_USDC'; end if;
  update public.offers set status = 'matched' where id = o.id;
  return private.deal(me);
end $$;

-- 「会えた・入れ替わった」。2人とも押したときに、はじめてお礼が動く。模擬の相手は一緒に押す
create function public.confirm_meeting(p_match uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := (select auth.uid()); o public.offers; m public.matches; asker text;
begin
  select k.* into o from public.offers k join public.matches x on x.offer_id = k.id where x.ask_id = p_match for update of k;
  select user_id into asker from public.asks where id = p_match and status = 'open' for update;
  if me is null or asker is null or (asker <> me and o.user_id is distinct from me) then raise exception 'ASK_CLOSED'; end if;
  update public.matches set hurrier_met = hurrier_met or asker = me,
    yielder_met = yielder_met or o.user_id is null or o.user_id = me
    where ask_id = p_match returning * into m;
  if m.hurrier_met and m.yielder_met then
    update public.matches set lot_id = private.earn(o.user_id, private.realm_of(o), o.thanks) where ask_id = p_match;
    update public.asks set status = 'done' where id = p_match;
    update public.offers set status = 'done' where id = o.id;
  end if;
  return private.deal(me);
end $$;

-- 取り消す。押さえた分は元の束に戻る。頼んだ人が取り消すと条件はまた選べ、出した人が取り消すと条件も終わる。
-- p_match は、押した人の画面に出ていたマッチ。今と違えば、知らない約束を壊さないように止める
create function public.cancel_offer(p_offer uuid, p_match uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := (select auth.uid()); o public.offers; a public.asks;
begin
  select * into o from public.offers where id = p_offer and status in ('open', 'matched') for update;
  select k.* into a from public.asks k join public.matches m on m.ask_id = k.id
    where m.offer_id = o.id and k.status = 'open' for update of k;
  if me is null or (o.user_id is distinct from me and a.user_id is distinct from me) then raise exception 'ASK_CLOSED'; end if;
  if a.id is distinct from p_match then raise exception 'DEAL_CHANGED'; end if;
  if a.id is not null then
    if not (select private.cancellable(me, m) from public.matches m where m.ask_id = a.id) then
      raise exception 'ALREADY_MET'; end if;
    perform private.give_back(a.id);
    update public.asks set status = 'closed' where id = a.id;
  end if;
  update public.offers set status = case when o.user_id = me then 'closed' else 'open' end where id = o.id;
  return private.deal(me);
end $$;

-- 届いたお礼に、いつかの自分への一言を付ける。付けられるのは、ゆずった本人が1回だけ
create function public.leave_message(p_offer uuid, p_message text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := (select auth.uid());
begin
  update public.usdc_lots l set message_key = p_message from public.matches m
    where m.offer_id = p_offer and m.lot_id = l.id and l.owner_id = me and l.message_key is null;
  if not found then raise exception 'ASK_CLOSED'; end if;
  return private.deal(me);
end $$;

create function public.my_deal()
returns jsonb language sql stable security definer set search_path = '' as $$ select private.deal((select auth.uid())) $$;

revoke execute on all functions in schema public from public;
revoke execute on all functions in schema private from public;
grant execute on function public.list_spots, public.post_offer, public.find_offers, public.ask_offer,
  public.confirm_meeting, public.cancel_offer, public.leave_message, public.my_deal to authenticated;
