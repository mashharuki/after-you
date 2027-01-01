-- 会えたことは、番号で確かめる。払う人が見せた4桁を、ゆずる人が入力すると、お礼が動く。
-- 2人がそれぞれ「会えた」を押すのと、合言葉の答え合わせは、これに替わる

-- 番号は、推測できない乱数（gen_random_uuid）から作る。16進7桁なので、10000 で割った余りの偏りは無視できる
create function private.new_code()
returns text language sql volatile set search_path = '' as $$
  select lpad(((('x' || left(gen_random_uuid()::text, 7))::bit(28)::int) % 10000)::text, 4, '0')
$$;

alter table public.matches
  drop column word, drop column hurrier_met, drop column yielder_met,
  add column code text not null default private.new_code(),
  -- 0 になった番号は使えない。払う人が作り直すまで止めるので、試し続けても当たらない
  add column tries_left int not null default 5 check (tries_left between 0 and 5);
alter table public.offers drop column word;

drop function private.cancellable(text, public.matches);
drop function public.post_offer(text, text, text, int, int, int, text, text, text);
drop function public.ask_offer(uuid, text, text);
drop function public.confirm_meeting(uuid);

-- 本人から見た約束。目印は、マッチしている間だけ見せる。番号は、払う人にだけ見せる
create or replace function private.deal(p_me text)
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
      select jsonb_build_object('matchId', m.ask_id, 'meet', o.meet,
        'mine', case d.role when 'hurrier' then m.wear else o.wear end,
        'partner', case d.role when 'hurrier' then o.wear else m.wear end,
        'code', case when d.role = 'hurrier' and m.tries_left > 0 then m.code end, 'triesLeft', m.tries_left)
      from public.matches m where m.ask_id = d.ask_id) end)
  from mine d join public.offers o on o.id = d.offer_id
  order by d.status in ('waiting', 'matched') desc, d.at desc limit 1
$$;

create function public.post_offer(p_spot text, p_kind text, p_line text, p_sooner int, p_thanks int, p_stay int,
  p_meet text, p_wear text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := (select auth.uid());
begin
  perform private.start_deal(me);
  if p_stay is null or p_stay not between 5 and 180 or not exists (select 1 from public.spots where key = p_spot) then
    raise exception 'BAD_REQUEST'; end if;
  insert into public.offers (user_id, spot_key, kind, line, minutes_sooner, thanks, until, meet, wear)
    values (me, p_spot, p_kind, btrim(p_line), p_sooner, p_thanks, now() + make_interval(mins => p_stay), p_meet, p_wear);
  return private.deal(me);
end $$;

-- 1人で開いても流れを試せるように、その人だけに見える模擬の条件を置く。使い終わったものは出し直し、数は増やさない
create or replace function private.stock_samples(p_me text)
returns void language sql set search_path = '' as $$
  insert into public.offers as o (visitor_id, sample_no, spot_key, kind, line, minutes_sooner, thanks, until, meet, wear)
  select p_me, n, spot, kind, line, sooner, thanks, now() + make_interval(mins => stay), meet, wear from (values
    (1, 'tokyo', 'platform', '3号車の列 / Car 3', 8, 500000, 25, 'line_end', 'red_top'),
    (2, 'tokyo', 'counter', 'おみやげのレジ / Gift shop', 5, 0, 40, 'entrance', 'hat'),
    (3, 'shinjuku', 'platform', '7号車の列 / Car 7', 6, 300000, 20, 'line_front', 'yellow_bag'),
    (4, 'shibuya', 'counter', 'パン屋のレジ / Bakery', 10, 200000, 30, 'staff', 'white_top'),
    (5, 'ueno_zoo', 'facility', '入園ゲート / Entrance gate', 20, 1500000, 60, 'entrance', 'blue_top'),
    (6, 'skytree', 'facility', '展望台の受付 / Observation deck', 15, 1000000, 45, 'staff', 'black_top')
  ) s (n, spot, kind, line, sooner, thanks, stay, meet, wear)
  on conflict (visitor_id, sample_no) do update set status = 'open', until = excluded.until
    where o.status in ('done', 'closed') or (o.status = 'open' and o.until <= now())
$$;

-- 条件を選ぶ。条件を出した時点で「いいよ」と言っているので、ここでマッチする。お礼は押さえるだけで、まだ渡さない
create function public.ask_offer(p_offer uuid, p_wear text)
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
  insert into public.matches (ask_id, offer_id, wear) values (a, o.id, p_wear);
  got := private.take(a, me, r, 'past_self', 'yielded', o.thanks);
  got := got + private.take(a, me, r, 'trial', 'trial', o.thanks - got);  -- 先に使うと、過去の自分が出てこない
  if got < o.thanks then raise exception 'NOT_ENOUGH_USDC'; end if;
  update public.offers set status = 'matched' where id = o.id;
  return private.deal(me);
end $$;

-- ゆずる人が番号を入力する。合えば、お礼が動く。模擬の相手は入力できないので、払う人の「見せた」で進める。
-- まちがいは例外にしない。例外にすると、減らした回数も元に戻る
create function public.enter_code(p_match uuid, p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := (select auth.uid()); o public.offers; m public.matches; asker text;
begin
  select k.* into o from public.offers k join public.matches x on x.offer_id = k.id where x.ask_id = p_match for update of k;
  select user_id into asker from public.asks where id = p_match and status = 'open' for update;
  if me is null or asker is null or coalesce(o.user_id, asker) <> me then raise exception 'ASK_CLOSED'; end if;
  select * into m from public.matches where ask_id = p_match;
  if o.user_id is not null and (m.tries_left = 0 or p_code is distinct from m.code) then
    update public.matches set tries_left = greatest(tries_left - 1, 0) where ask_id = p_match;
    return private.deal(me);
  end if;
  update public.matches set lot_id = private.earn(o.user_id, private.realm_of(o), o.thanks) where ask_id = p_match;
  update public.asks set status = 'done' where id = p_match;
  update public.offers set status = 'done' where id = o.id;
  return private.deal(me);
end $$;

-- 使えなくなった番号を、払う人が作り直す。使える番号があるうちは変えない
create function public.renew_code(p_match uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := (select auth.uid());
begin
  perform from public.asks where id = p_match and user_id = me and status = 'open' for update;
  if not found then raise exception 'ASK_CLOSED'; end if;
  update public.matches set code = private.new_code(), tries_left = 5 where ask_id = p_match and tries_left = 0;
  return private.deal(me);
end $$;

-- 取り消す。押さえた分は元の束に戻る。頼んだ人が取り消すと条件はまた選べ、出した人が取り消すと条件も終わる。
-- お礼は番号が合ったときに動くので、それまでは2人とも取り消せる。
-- p_match は、押した人の画面に出ていたマッチ。今と違えば、知らない約束を壊さないように止める
create or replace function public.cancel_offer(p_offer uuid, p_match uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := (select auth.uid()); o public.offers; a public.asks;
begin
  select * into o from public.offers where id = p_offer and status in ('open', 'matched') for update;
  select k.* into a from public.asks k join public.matches m on m.ask_id = k.id
    where m.offer_id = o.id and k.status = 'open' for update of k;
  if me is null or (o.user_id is distinct from me and a.user_id is distinct from me) then raise exception 'ASK_CLOSED'; end if;
  if a.id is distinct from p_match then raise exception 'DEAL_CHANGED'; end if;
  if a.id is not null then
    perform private.give_back(a.id);
    update public.asks set status = 'closed' where id = a.id;
  end if;
  update public.offers set status = case when o.user_id = me then 'closed' else 'open' end where id = o.id;
  return private.deal(me);
end $$;

revoke execute on all functions in schema public from public;
revoke execute on all functions in schema private from public;
grant execute on function public.post_offer, public.ask_offer, public.enter_code, public.renew_code to authenticated;
