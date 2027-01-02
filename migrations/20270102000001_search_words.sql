-- 「Kyoto」で「Tokyo Tower」が出ないようにする。空白を消してから探すと「tokyotower」の途中に「kyoto」が現れる。
-- 語の中で見つかるか、語の頭から始まるときだけ一致とする。spots.search はもう使わないが、列を消さずに残す
create function private.names_place(p_names text, p_query text)
returns boolean language sql immutable set search_path = '' as $$
  select strpos(p_names, p_query) > 0 or exists (
    select 1 from generate_series(1, length(p_names)) at
    where (at = 1 or substr(p_names, at - 1, 1) in (' ', '|', '-'))
      and starts_with(replace(substr(p_names, at), ' ', ''), p_query))
$$;

create or replace function public.find_offers(p_query text, p_kind text default null, p_free boolean default false)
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
        and (p_kind is null or o.kind = p_kind) and (o.thanks = 0 or not p_free)
        and private.names_place(lower(s.name_ja || '|' || s.name_en || '|' || s.aliases), q)
      order by o.minutes_sooner desc, o.until, o.id limit 50) x));
end $$;

revoke execute on all functions in schema private from public;
