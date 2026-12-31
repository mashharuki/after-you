-- 1人で試す模擬の列。模擬の客は user_id が null で、本人が進めたときだけ動く

create function private.wallet(p_owner text, p_realm text)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'saved', (select coalesce(sum(minutes_left), 0) from public.minute_lots where owner_id = p_owner and realm = p_realm),
    'owed', coalesce((select outstanding from public.future_loans where owner_id = p_owner and realm = p_realm), 0))
$$;

-- 画面に見せてよい列の形。名前も利用者IDも含めない
create function private.line(p_queue uuid, p_me text)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'queueId', q.id,
    'minutesPerPerson', q.minutes_per_person,
    'people', (select jsonb_agg(jsonb_build_object('placeId', p.id, 'me', p.user_id is not distinct from p_me) order by p.slot)
      from public.places p where p.queue_id = q.id and p.status = 'waiting'),
    'wallet', private.wallet(p_me, q.realm))
  from public.queues q where q.id = p_queue
$$;

-- 集まった分で入れ替われる人のうち、いちばん前の人。FlexMatch に替えるときはここだけを差し替える
create function private.find_yielder(p_ask uuid)
returns uuid language sql stable set search_path = '' as $$
  select y.id
  from public.asks a
  join public.places x on x.id = a.place_id and x.status = 'waiting'
  join public.queues q on q.id = x.queue_id
  join public.places y on y.queue_id = q.id and y.status = 'waiting' and y.can_yield and y.slot < x.slot
  where a.id = p_ask
    and q.minutes_per_person * (select count(*) from public.places b
          where b.queue_id = q.id and b.status = 'waiting' and b.slot > y.slot and b.slot <= x.slot)
        <= (select coalesce(sum(minutes), 0) from public.contributions where ask_id = a.id)
  order by y.slot limit 1
$$;

create function public.start_demo(p_scene text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := (select auth.uid()); v_queue uuid; my_spot int; old_ask uuid;
begin
  if me is null then raise exception 'SIGN_IN_REQUIRED'; end if;
  if p_scene is null or p_scene not in ('hurry', 'calm') then raise exception 'BAD_REQUEST'; end if;
  perform pg_advisory_xact_lock(hashtextextended('demo' || me, 0));
  if exists (select 1 from public.places p join public.queues q on q.id = p.queue_id
    where p.user_id = me and p.status = 'waiting' and q.realm = 'real') then raise exception 'ALREADY_IN_LINE'; end if;
  select a.id into old_ask from public.asks a join public.places p on p.id = a.place_id
    where p.user_id = me and p.status = 'waiting' and a.status = 'open';
  if old_ask is not null then perform public.close_ask(old_ask); end if;
  update public.places set status = 'left' where user_id = me and status = 'waiting';

  my_spot := case p_scene when 'hurry' then 6 else 2 end;
  insert into public.queues (name, realm, owner_id, minutes_per_person)
    values ('demo', 'demo', me, case p_scene when 'hurry' then 2 else 4 end) returning id into v_queue;
  insert into public.places (queue_id, user_id, slot, can_yield)
    select v_queue, case when n = my_spot then me end, n, n <> my_spot from generate_series(1, 6) n;
  return private.line(v_queue, me);
end $$;

create function public.ask_in_line(p_queue uuid, p_needed int, p_borrow boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := (select auth.uid()); v_place uuid; v_ask uuid;
begin
  select id into v_place from public.places where queue_id = p_queue and user_id = me and status = 'waiting' for update;
  if v_place is null then raise exception 'NOT_IN_LINE'; end if;
  if exists (select 1 from public.asks where place_id = v_place and status = 'open') then raise exception 'ALREADY_ASKING'; end if;
  v_ask := public.open_ask(v_place, p_needed, p_borrow);
  return jsonb_build_object(
    'askId', v_ask,
    'helpers', (select coalesce(jsonb_agg(case c.kind
        when 'past_self' then jsonb_build_object('kind', c.kind, 'minutes', c.minutes, 'earnedAt', l.earned_at, 'message', l.message_key)
        else jsonb_build_object('kind', c.kind, 'minutes', c.minutes) end order by c.id), '[]')
      from public.contributions c join public.minute_lots l on l.id = c.lot_id where c.ask_id = v_ask),
    'yielderPlaceId', private.find_yielder(v_ask));
end $$;

-- 模擬の客が「いいよ」と答える。模擬の列の、自分の頼みにだけ使える
create function public.accept_by_demo(p_ask uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := (select auth.uid()); v_queue uuid; v_yielder uuid;
begin
  select q.id into v_queue from public.asks a join public.places p on p.id = a.place_id join public.queues q on q.id = p.queue_id
    where a.id = p_ask and a.user_id = me and a.status = 'open' and q.realm = 'demo';
  if v_queue is null then raise exception 'ASK_CLOSED'; end if;
  v_yielder := private.find_yielder(p_ask);
  if v_yielder is null then raise exception 'NOBODY_CAN_YIELD'; end if;
  perform private.swap(p_ask, v_yielder);
  return private.line(v_queue, me);
end $$;

-- 模擬の列で、いちばん後ろの客が頼み、自分がゆずる。客の分は模擬の列の中だけで作る
create function public.yield_in_demo(p_queue uuid, p_message text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := (select auth.uid()); q public.queues; mine public.places; asker public.places; cost int; v_ask uuid; v_lot uuid;
begin
  select * into q from public.queues where id = p_queue and realm = 'demo' for update;
  select * into mine from public.places where queue_id = q.id and user_id = me and status = 'waiting';
  if mine.id is null then raise exception 'NOT_IN_LINE'; end if;
  select * into asker from public.places where queue_id = q.id and user_id is null and status = 'waiting' and slot > mine.slot
    order by slot desc limit 1;
  if asker.id is null then raise exception 'LINE_MOVED'; end if;
  select count(*) * q.minutes_per_person into cost from public.places
    where queue_id = q.id and status = 'waiting' and slot > mine.slot and slot <= asker.slot;
  insert into public.asks (place_id, user_id, needed) values (asker.id, 'demo', cost) returning id into v_ask;
  insert into public.minute_lots (realm, source, minutes, minutes_left) values ('demo', 'yielded', cost, 0) returning id into v_lot;
  insert into public.contributions (ask_id, lot_id, giver_id, kind, minutes) values (v_ask, v_lot, 'demo', 'friend', cost);
  perform private.swap(v_ask, mine.id, p_message);
  return private.line(q.id, me);
end $$;

revoke execute on all functions in schema public from public;
revoke execute on all functions in schema private from public;
grant execute on function public.start_demo, public.ask_in_line, public.accept_by_demo, public.yield_in_demo to authenticated;
