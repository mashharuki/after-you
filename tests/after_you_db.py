"""migrations を順に適用して、本物の PostgreSQL で試す。実行: python3 tests/after_you_db.py migrations/*.sql （psycopg と PostgreSQL 16 以上。after_you_test というDBを作り直す）"""
import os, psycopg, random, threading, sys, pathlib
DSN = os.environ.get("TEST_PG", "host=/var/run/postgresql user=postgres") + " dbname="
with psycopg.connect(DSN + "postgres", autocommit=True) as c:
    c.execute("drop database if exists after_you_test"); c.execute("create database after_you_test")
    for r in ("anon", "authenticated"):
        if not c.execute("select 1 from pg_roles where rolname=%s", (r,)).fetchone(): c.execute(f"create role {r}")
db = psycopg.connect(DSN + "after_you_test", autocommit=True)
db.execute("create schema auth; grant usage on schema auth to authenticated;"
           "create function auth.uid() returns text language sql stable as $$ select nullif(current_setting('test.uid', true), '') $$")
for path in sys.argv[1:]: db.execute(pathlib.Path(path).read_text())

def call(user, sql, args=()):
    """ログインした人として1つの処理を実行し、結果かエラー名を返す"""
    with psycopg.connect(DSN + "after_you_test") as c:
        c.execute("select set_config('test.uid', %s, false)", (user,)); c.execute("set role authenticated")
        try: return c.execute(sql, args).fetchone()[0]
        except psycopg.Error as e: c.rollback(); return "ERR " + str(e).split("\n")[0]

def queue(users, realm="real"):
    """前にいた列を全員が抜け、新しい列に順に並ぶ"""
    db.execute("update places set status='left' where status='waiting'")
    q = db.execute("insert into queues(name,realm,owner_id) values('t',%s,'o') returning id", (realm,)).fetchone()[0]
    return q, [db.execute("insert into places(queue_id,user_id,slot,can_yield) values(%s,%s,%s,true) returning id", (q, u, i + 1)).fetchone()[0] for i, u in enumerate(users)]
def order(q): return [r[0] for r in db.execute("select user_id from places where queue_id=%s and status='waiting' order by slot", (q,))]
def left(u, realm="real"): return db.execute("select coalesce(sum(minutes_left),0) from minute_lots where owner_id=%s and realm=%s", (u, realm)).fetchone()[0]
def owed(u, realm="real"): return (db.execute("select outstanding from future_loans where owner_id=%s and realm=%s", (u, realm)).fetchone() or [0])[0]
# 模擬の客が持ち込んだ分は差し引く
def total(): return db.execute("select (select coalesce(sum(minutes_left),0) from minute_lots)+(select coalesce(sum(c.minutes),0) from contributions c join asks a on a.id=c.ask_id where a.status='open')-(select coalesce(sum(outstanding),0) from future_loans)-(select coalesce(sum(minutes),0) from contributions where giver_id='demo')").fetchone()[0]
def token(a): return db.execute("select share_token from asks where id=%s", (a,)).fetchone()[0]
fails = []
def ok(name, got, want):
    print(("ok   " if got == want else "NG   ") + name, "" if got == want else f"got={got} want={want}"); fails.append(got != want)
ASK, ACC, GIFT, CLOSE = "select open_ask(%s,%s,%s)", "select accept_ask(%s,%s)", "select gift_minutes(%s,%s)", "select close_ask(%s)::text"
START, INLINE, DEMO, YIELD = "select start_demo(%s)", "select ask_in_line(%s,%s,%s)", "select accept_by_demo(%s)", "select yield_in_demo(%s,%s)"
def spot(line): return [x["me"] for x in line["people"]].index(True)
def ids(line): return [x["placeId"] for x in line["people"]]
def earn(user, people):
    """people 人うしろの人にゆずり、1人2分ずつ貯める"""
    late = f"late{random.random()}"; _, p = queue([user] + [None] * (people - 1) + [late])
    call(user, ACC, (call(late, ASK, (p[-1], people * 2, True)), p[0]))

def test_two_people_swap_and_nobody_else_moves():
    q, p = queue(list("abcdef")); a = call("f", ASK, (p[5], 8, True))
    ok("初めての人は未来から8分借りる", owed("f"), 8)
    ok("8分で4人分前へ", call("b", ACC, (a, p[1])), 8)
    ok("間の人は動かない", order(q), list("afcdeb"))
    ok("ゆずった人に8分", left("b"), 8)
    ok("同じ頼みは2度使えない", call("c", ACC, (a, p[2])), "ERR ASK_CLOSED")
    ok("分の合計は変わらない", total(), 0)

def test_accepting_needs_enough_minutes_and_your_own_place():
    earn("poor", 4); q, p = queue(["x", "y", "z", "w", "v", "poor"]); a = call("poor", ASK, (p[5], 10, False))
    ok("足りないと入れ替わらない", call("x", ACC, (a, p[0])), "ERR NOT_ENOUGH_MINUTES")
    ok("他人の場所では承諾できない", call("z", ACC, (a, p[0])), "ERR NOT_YOUR_PLACE")

def test_changing_your_mind_returns_the_minutes():
    earn("mind", 4); q, p = queue(["x", "new", "mind"]); a = call("mind", ASK, (p[2], 8, False))
    taken = left("mind"); call("mind", CLOSE, (a,)); ok("やめたら8分が戻る", (taken, left("mind")), (0, 8))
    a = call("new", ASK, (p[1], 2, True)); taken = owed("new"); call("new", CLOSE, (a,)); ok("使わない前借りは消える", (taken, owed("new")), (2, 0))
    a = call("mind", ASK, (p[2], 8, False)); ok("近い人なら余りが戻る", (call("new", ACC, (a, p[1])), left("mind")), (2, 6))

def test_oldest_minutes_are_spent_first():
    for days, people in ((3, 1), (14, 2)):
        earn("old", people); db.execute("update minute_lots set earned_at = now() - make_interval(days => %s) where owner_id='old' and earned_at > now() - interval '1 day'", (days,))
    q, p = queue(["x", "y", "old"]); call("old", ASK, (p[2], 5, False))
    ok("古い束から使う", [tuple(r) for r in db.execute("select extract(day from now() - earned_at)::int, minutes_left from minute_lots where owner_id='old' order by earned_at")], [(14, 0), (3, 1)])

def test_friends_send_only_minutes_they_waited_for():
    earn("kind", 4); q, p = queue(["x", "loan", "need"]); call("loan", ASK, (p[1], 2, True)); a = call("need", ASK, (p[2], 4, False))
    ok("前借りした人は送れない", call("loan", GIFT, (token(a), 2)), "ERR NO_MINUTES")
    ok("自分には送れない", call("need", GIFT, (token(a), 2)), "ERR OWN_ASK")
    ok("友だちが必要な分だけ送れる", call("kind", GIFT, (token(a), 9)), 4)
    ok("届いた分で前に出る", call("x", ACC, (a, p[0])), 4); ok("合計は変わらない", total(), 0)

def test_simulated_minutes_stay_in_simulated_lines():
    earn("both", 4); ok("模擬の分は別", left("both", "demo"), 0)
    q, p = queue([None, None, "both"], "demo"); a = call("both", ASK, (p[2], 4, False))
    ok("本物の分は模擬の列で使えない", call("both", DEMO, (a,)), "ERR NOBODY_CAN_YIELD")
    call("both", CLOSE, (a,)); a = call("both", ASK, (p[2], 4, True)); call("both", DEMO, (a,))
    ok("模擬の客がゆずる", (order(q), left("both")), (["both", None, None], 8))

def test_giving_up_a_place_pays_the_loan_first():
    q, p = queue(["x", "y", "debt"]); call("x", ACC, (call("debt", ASK, (p[2], 4, True)), p[0])); was = owed("debt")
    earn("debt", 1); once = (owed("debt"), left("debt")); earn("debt", 2)
    ok("ゆずると未来の自分に返し、残りを貯める", (was, once, (owed("debt"), left("debt"))), (4, (2, 0), (0, 2)))

def test_giving_up_a_place_cancels_your_own_request():
    earn("pal", 5); q, p = queue(["x", "two", "late"]); a = call("two", ASK, (p[1], 22, True)); ok("友だちも出す", call("pal", GIFT, (token(a), 3)), 2)
    b = call("late", ASK, (p[2], 2, True)); ok("頼んでいる途中でもゆずれる", call("two", ACC, (b, p[1])), 2)
    ok("自分の頼みは終わり、前借りも消える", (call("x", ACC, (a, p[0])), owed("two"), left("two")), ("ERR ASK_CLOSED", 0, 2))
    ok("友だちの分は友だちに戻る", left("pal"), 10); ok("分の合計は変わらない", total(), 0)
    l = call("two2", START, ("calm",)); call("two2", INLINE, (l["queueId"], 8, True))
    ok("模擬の列でも、借りは二重に引かれない", call("two2", YIELD, (l["queueId"], "coffee"))["wallet"], {"saved": 16, "owed": 0})
    ok("そのあとも始められる", call("two2", START, ("hurry",))["wallet"], {"saved": 16, "owed": 0})

def test_wallets_and_inner_functions_are_private():
    earn("rich", 4); q, p = queue(["x", "y"]); a = call("y", ASK, (p[1], 2, True))
    ok("内側の関数は直接呼べない", call("y", "select private.swap(%s,%s)", (a, p[0]))[:21], "ERR permission denied")
    ok("他人の財布は見えない", [call(u, "select count(*) from minute_lots where owner_id='rich'") for u in ("x", "rich")], [0, 1])

def test_first_solo_visit_borrows_from_the_future_self():
    l = call("solo", START, ("hurry",)); ok("急ぐ日は6番目で始まる", (spot(l), len(l["people"]), l["wallet"]), (5, 6, {"saved": 0, "owed": 0}))
    ok("他の人の名前もIDも返さない", {k for x in l["people"] for k in x}, {"placeId", "me"})
    k = call("solo", INLINE, (l["queueId"], 8, True))
    ok("初めては未来の自分だけが出す", (k["helpers"], k["yielderPlaceId"]), ([{"kind": "future_self", "minutes": 8}], l["people"][1]["placeId"]))
    ok("続けて2度は頼めない", call("solo", INLINE, (l["queueId"], 8, True)), "ERR ALREADY_ASKING")
    m = call("solo", DEMO, (k["askId"],)); was = ids(l)
    ok("2番目の人とだけ入れ替わる", (ids(m), m["wallet"]), ([was[0], was[5], was[2], was[3], was[4], was[1]], {"saved": 0, "owed": 8}))

def test_the_past_self_pays_with_the_message_left_behind():
    l = call("again", START, ("hurry",)); call("again", DEMO, (call("again", INLINE, (l["queueId"], 8, True))["askId"],))
    c = call("again", START, ("calm",)); y = call("again", YIELD, (c["queueId"], "coffee"))
    ok("16分ゆずり、8分返して8分貯まる", (spot(c), spot(y), y["wallet"]), (1, 5, {"saved": 8, "owed": 0}))
    ok("後ろに誰もいなければゆずれない", call("again", YIELD, (c["queueId"], "coffee")), "ERR LINE_MOVED")
    l = call("again", START, ("hurry",)); h = call("again", INLINE, (l["queueId"], 8, True))["helpers"]
    ok("次は過去の自分が一言つきで出す", [(x["kind"], x["minutes"], x["message"]) for x in h], [("past_self", 8, "coffee")])
    l = call("again", START, ("hurry",)); ok("やり直すと頼みは閉じて分が戻る", (l["wallet"], order(l["queueId"]).count("again")), ({"saved": 8, "owed": 0}, 1))

def test_borrowing_stops_at_20_minutes():
    for _ in range(3): l = call("lim", START, ("hurry",)); k = call("lim", INLINE, (l["queueId"], 8, True)); call("lim", DEMO, (k["askId"],))
    l = call("lim", START, ("hurry",)); k = call("lim", INLINE, (l["queueId"], 8, True))
    ok("前借りは20分で止まる", (l["wallet"]["owed"], k["helpers"], k["yielderPlaceId"]), (20, [], None))

def test_solo_lines_belong_to_one_signed_in_person():
    l = call("mine", START, ("hurry",)); k = call("mine", INLINE, (l["queueId"], 8, True))
    ok("他人の列では頼めない", call("a", INLINE, (l["queueId"], 8, True)), "ERR NOT_IN_LINE")
    ok("他人は進められない", call("a", DEMO, (k["askId"],)), "ERR ASK_CLOSED")
    ok("サインインなしでは始められない", call("", START, ("hurry",)), "ERR SIGN_IN_REQUIRED")
    ok("決まった一言しか残せない", call("mine", YIELD, (call("mine", START, ("calm",))["queueId"], "<b>")).startswith('ERR new row for relation "minute_lots" violates'), True)
    queue(["busy"]); ok("本物の列にいる間は試せない", call("busy", START, ("hurry",)), "ERR ALREADY_IN_LINE")

def test_only_one_of_four_simultaneous_accepts_wins():
    bad = []
    for _ in range(20):
        us = [f"r{random.random()}" for _ in range(6)]; q, p = queue(us); a = call(us[5], ASK, (p[5], 10, True)); res = []
        ts = [threading.Thread(target=lambda i=i: res.append(call(us[i], ACC, (a, p[i])))) for i in range(4)]
        [t.start() for t in ts]; [t.join() for t in ts]
        if sum(isinstance(r, int) for r in res) != 1 or sorted(order(q)) != sorted(us): bad.append(res)
    ok("4人が同時に承諾しても入れ替わるのは1回だけ（20回）", bad, []); ok("分の合計は変わらない", total(), 0)

def test_random_moves_never_create_minutes():
    random.seed(1); us = [f"u{i}" for i in range(12)]; done = 0; bad = 0
    for _ in range(60):
        random.shuffle(us); q, p = queue(us)
        for _ in range(4):
            i = random.randrange(1, 12); a = call(us[i], ASK, (p[i], random.randint(2, 22), random.random() < .5))
            if str(a).startswith("ERR"): continue
            if random.random() < .5: call(random.choice(us), GIFT, (token(a), random.randint(1, 9)))
            before = order(q); j = random.randrange(12); r = call(us[j], ACC, (a, p[j])); after = order(q)
            if isinstance(r, int): done += 1; bad += [u for u in before if u not in (us[i], us[j])] != [u for u in after if u not in (us[i], us[j])] or sum(x != y for x, y in zip(before, after)) != 2
            elif random.random() < .5: call(us[i], CLOSE, (a,))
            bad += total() != 0
    ok(f"でたらめ操作で{done}回の入れ替え、違反0", (done > 0, bad), (True, 0))

for name, test in list(globals().items()):
    if name.startswith("test_"): print(name); test()
print("失敗", sum(fails), "/", len(fails)); sys.exit(any(fails))
