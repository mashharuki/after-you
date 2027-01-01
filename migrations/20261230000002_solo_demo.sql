-- 1人で試す模擬の列。模擬の客は user_id が null で、本人が進めたときだけ動く

create function private.wallet(p_owner text, p_realm text)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('saved', coalesce(sum(amount_left) filter (where source = 'yielded'), 0),
    'trial', coalesce(sum(amount_left) filter (where source = 'trial'), 0))
  from public.usdc_lots where owner_id = p_owner and realm = p_realm
$$;

-- お礼を出してくれる人の形。過去の自分だけが、日時と一言を持つ
create function private.helper(p_kind text, p_amount bigint, p_lot public.usdc_lots)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('kind', p_kind, 'amount', p_amount) || case p_kind when 'past_self'
    then jsonb_build_object('earnedAt', p_lot.earned_at, 'message', p_lot.message_key) else '{}' end
$$;

-- 画面に見せてよい列の形。名前も利用者IDも含めない
create function private.line(p_queue uuid, p_me text)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'queueId', q.id,
    'minutesPerPerson', q.minutes_per_person,
    'thanks', (select p.thanks from public.places p where p.queue_id = q.id and p.user_id = p_me and p.status = 'waiting'),
    'people', (select jsonb_agg(jsonb_build_object('placeId', p.id, 'me', p.user_id is not distinct from p_me) order by p.slot)
      from public.places p where p.queue_id = q.id and p.status = 'waiting'),
    'wallet', private.wallet(p_me, q.realm))
  from public.queues q where q.id = p_queue
$$;

-- 集まった USDC で入れ替われる人のうち、いちばん前の人。FlexMatch に替えるときはここだけを差し替える
create function private.find_yielder(p_ask uuid)
returns uuid language sql stable set search_path = '' as $$
  select y.id
  from public.asks a
  join public.places x on x.id = a.place_id and x.status = 'waiting'
  join public.queues q on q.id = x.queue_id
  join public.places y on y.queue_id = q.id and y.status = 'waiting' and y.slot < x.slot
  where a.id = p_ask
    and y.thanks <= (select coalesce(sum(amount), 0) from public.contributions where ask_id = a.id)
  order by y.slot limit 1
$$;

-- 答えずに離れた物語の頼みを閉じ、押さえた分を戻す。本物の列の頼みには触れない
create function private.leave_story(p_me text)
returns void language plpgsql set search_path = '' as $$
declare v_ask uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('demo' || p_me, 0));
  for v_ask in select a.id from public.asks a join public.places p on p.id = a.place_id join public.queues q on q.id = p.queue_id
    where a.user_id = p_me and a.status = 'open' and q.realm = 'demo' for update of a
  loop
    perform private.give_back(v_ask);
    update public.asks set status = 'closed' where id = v_ask;
  end loop;
end $$;

create function public.start_demo(p_scene text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := (select auth.uid()); v_queue uuid; my_spot int;
begin
  if me is null then raise exception 'SIGN_IN_REQUIRED'; end if;
  if p_scene is null or p_scene not in ('hurry', 'calm') then raise exception 'BAD_REQUEST'; end if;
  perform pg_advisory_xact_lock(hashtextextended('demo' || me, 0));
  if exists (select 1 from public.places p join public.queues q on q.id = p.queue_id
    where p.user_id = me and p.status = 'waiting' and q.realm = 'real') then raise exception 'ALREADY_IN_LINE'; end if;
  perform private.leave_story(me);
  update public.places set status = 'left' where user_id = me and status = 'waiting';

  -- 急ぐ日は、先頭のほかの4人が 0.50 USDC でゆずる。急いでいない日は、自分が 0.50 USDC でゆずる
  my_spot := case p_scene when 'hurry' then 6 else 2 end;
  insert into public.queues (name, realm, owner_id, minutes_per_person)
    values ('demo', 'demo', me, case p_scene when 'hurry' then 2 else 4 end) returning id into v_queue;
  insert into public.places (queue_id, user_id, slot, thanks)
    select v_queue, case when n = my_spot then me end, n,
      case when (p_scene = 'calm') = (n = my_spot) and n > 1 then 500000 end from generate_series(1, 6) n;
  return private.line(v_queue, me);
end $$;

-- いちばん前のゆずってくれる人に、その人が決めたお礼で頼む。額は画面から受け取らない
create function public.ask_in_line(p_queue uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := (select auth.uid()); mine public.places; price int; got int; v_ask uuid;
begin
  select * into mine from public.places where queue_id = p_queue and user_id = me and status = 'waiting' for update;
  if mine.id is null then raise exception 'NOT_IN_LINE'; end if;
  if exists (select 1 from public.asks where place_id = mine.id and status = 'open') then raise exception 'ALREADY_ASKING'; end if;
  select thanks into price from public.places
    where queue_id = p_queue and status = 'waiting' and slot < mine.slot and thanks is not null order by slot limit 1;
  if price is null then raise exception 'NOBODY_CAN_YIELD'; end if;
  v_ask := public.open_ask(mine.id, price);
  select coalesce(sum(amount), 0) into got from public.contributions where ask_id = v_ask;
  return jsonb_build_object('askId', v_ask, 'thanks', price, 'missing', price - got,
    'helpers', (select coalesce(jsonb_agg(private.helper(c.kind, c.amount, l) order by c.id), '[]')
      from public.contributions c join public.usdc_lots l on l.id = c.lot_id where c.ask_id = v_ask),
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

-- 模擬の列で、いちばん後ろの客が頼み、自分がゆずる。客のお礼は、アプリが模擬の列の中だけで用意する
create function public.yield_in_demo(p_queue uuid, p_message text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := (select auth.uid()); q public.queues; mine public.places; asker public.places; v_ask uuid; v_lot uuid;
begin
  select * into q from public.queues where id = p_queue and realm = 'demo' for update;
  select * into mine from public.places where queue_id = q.id and user_id = me and status = 'waiting';
  if mine.id is null then raise exception 'NOT_IN_LINE'; end if;
  -- 返事が届かずにもう一度頼まれたとき。2度は貯めず、ゆずった後の列をそのまま返す
  if exists (select 1 from public.swaps where yielder_place_id = mine.id) then return private.line(q.id, me); end if;
  select * into asker from public.places where queue_id = q.id and user_id is null and status = 'waiting' and slot > mine.slot
    order by slot desc limit 1;
  if asker.id is null then raise exception 'LINE_MOVED'; end if;
  if mine.thanks is null then raise exception 'NOBODY_CAN_YIELD'; end if;
  insert into public.asks (place_id, user_id, needed) values (asker.id, 'demo', mine.thanks) returning id into v_ask;
  insert into public.usdc_lots (realm, source, amount, amount_left) values ('demo', 'trial', mine.thanks, 0) returning id into v_lot;
  insert into public.contributions (ask_id, lot_id, giver_id, kind, amount) values (v_ask, v_lot, 'demo', 'trial', mine.thanks);
  perform private.swap(v_ask, mine.id, p_message);
  return private.line(q.id, me);
end $$;

revoke execute on all functions in schema public from public;
revoke execute on all functions in schema private from public;
grant execute on function public.start_demo, public.ask_in_line, public.accept_by_demo, public.yield_in_demo to authenticated;
