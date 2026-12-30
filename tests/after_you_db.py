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
    q = db.execute("insert into queues(name,realm,owner_id) values('t',%s,'o') returning id", (realm,)).fetchone()[0]
    return q, [db.execute("insert into places(queue_id,user_id,slot,can_yield) values(%s,%s,%s,true) returning id", (q, u, i + 1)).fetchone()[0] for i, u in enumerate(users)]
def order(q): return [r[0] for r in db.execute("select user_id from places where queue_id=%s and status='waiting' order by slot", (q,))]
def left(u, realm="real"): return db.execute("select coalesce(sum(minutes_left),0) from minute_lots where owner_id=%s and realm=%s", (u, realm)).fetchone()[0]
def owed(u, realm="real"): return (db.execute("select outstanding from future_loans where owner_id=%s and realm=%s", (u, realm)).fetchone() or [0])[0]
# 模擬の客が持ち込んだ分は差し引く
def total(): return db.execute("select (select coalesce(sum(minutes_left),0) from minute_lots)+(select coalesce(sum(c.minutes),0) from contributions c join asks a on a.id=c.ask_id where a.status='open')-(select coalesce(sum(outstanding),0) from future_loans)-(select coalesce(sum(minutes),0) from contributions where giver_id='demo')").fetchone()[0]
def clear(): db.execute("update places set status='left' where status='waiting'")
def ok(name, got, want):
    print(("ok   " if got == want else "NG   ") + name, "" if got == want else f"got={got} want={want}"); fails.append(got != want)
fails = []
DEMO = "select accept_by_demo(%s)"
ASK, ACC, GIFT, CLOSE = "select open_ask(%s,%s,%s)", "select accept_ask(%s,%s)", "select gift_minutes(%s,%s)", "select close_ask(%s)::text"
token = lambda a: db.execute("select share_token from asks where id=%s", (a,)).fetchone()[0]

q, p = queue(list("abcdef"))
a = call("f", ASK, (p[5], 8, True))
ok("初めての人は未来から8分借りる", owed("f"), 8)
ok("8分で4人分前へ", call("b", ACC, (a, p[1])), 8)
ok("間の人は動かない", order(q), list("afcdeb"))
ok("ゆずった人に8分", left("b"), 8)
ok("同じ頼みは2度使えない", call("c", ACC, (a, p[2])), "ERR ASK_CLOSED")
ok("分の合計は変わらない", total(), 0)
clear(); q, p = queue(list("xyzwfb"))
a = call("b", ASK, (p[5], 10, False)); 
ok("足りないと入れ替わらない", call("x", ACC, (a, p[0])), "ERR NOT_ENOUGH_MINUTES")
ok("他人の場所では承諾できない", call("z", ACC, (a, p[0])), "ERR NOT_YOUR_PLACE")
ok("前借りした人は送れない", call("f", GIFT, (token(a), 2)), "ERR NO_MINUTES")
ok("自分には送れない", call("b", GIFT, (token(a), 2)), "ERR OWN_ASK")
call("b", CLOSE, (a,)); ok("やめたら8分が戻る", left("b"), 8)
a = call("b", ASK, (p[5], 8, False)); ok("近い人なら余りが戻る", (call("w", ACC, (a, p[3])), left("b")), (4, 4))
a2 = call("z", ASK, (p[2], 4, False)); ok("友だちが必要な分だけ送れる", call("w", GIFT, (token(a2), 9)), 4)
ok("届いた分で前に出る", call("x", ACC, (a2, p[0])), 4); ok("合計は変わらない", total(), 0)
clear(); q, p = queue(["m", "n", "f"]); a = call("n", ASK, (p[1], 2, True)); 
ok("模擬の分は別", left("b", "demo"), 0)
clear(); q, p = queue([None, None, "b"], "demo"); a = call("b", ASK, (p[2], 4, False))
ok("本物の分は模擬の列で使えない", call("b", DEMO, (a,)), "ERR NOBODY_CAN_YIELD")
call("b", CLOSE, (a,)); a = call("b", ASK, (p[2], 4, True))
call("b", DEMO, (a,)); ok("模擬の客がゆずる", order(q), ["b", None, None])
clear(); q, p = queue(["f", "g", "h"]); a = call("h", ASK, (p[2], 4, True)); call("f", ACC, (a, p[0]))
ok("ゆずると未来の自分に返せる", (owed("f"), left("f")), (4, 0))
a = call("g", ASK, (p[1], 2, True)); b0 = owed("g"); call("g", CLOSE, (a,)); ok("使わない前借りは消える", (b0, owed("g")), (2, 0))
ok("内側の関数は直接呼べない", call("g", "select private.swap(%s,%s)", (a, p[0]))[:21], "ERR permission denied")
ok("他人の財布は見えない", call("a", "select count(*) from minute_lots where owner_id='b'"), 0)

# 1人で試す模擬の列：借りて前へ → ゆずって返す → 次は過去の自分が払う
START, INLINE, YIELD = "select start_demo(%s)", "select ask_in_line(%s,%s,%s)", "select yield_in_demo(%s,%s)"
spot = lambda line: [x["me"] for x in line["people"]].index(True)
l = call("solo", START, ("hurry",)); ok("急ぐ日は6番目で始まる", (spot(l), len(l["people"]), l["wallet"]), (5, 6, {"saved": 0, "owed": 0}))
ok("他人の列では頼めない", call("a", INLINE, (l["queueId"], 8, True)), "ERR NOT_IN_LINE")
k = call("solo", INLINE, (l["queueId"], 8, True))
ok("初めては未来の自分だけが出す", (k["helpers"], k["yielderPlaceId"]), ([{"kind": "future_self", "minutes": 8}], l["people"][1]["placeId"]))
ok("続けて2度は頼めない", call("solo", INLINE, (l["queueId"], 8, True)), "ERR ALREADY_ASKING")
ok("他人は進められない", call("a", DEMO, (k["askId"],)), "ERR ASK_CLOSED")
m = call("solo", DEMO, (k["askId"],)); ids = lambda x: [y["placeId"] for y in x["people"]]
was = ids(l); ok("2番目の人とだけ入れ替わる", (ids(m), m["wallet"]), ([was[0], was[5], was[2], was[3], was[4], was[1]], {"saved": 0, "owed": 8}))
c = call("solo", START, ("calm",)); y = call("solo", YIELD, (c["queueId"], "coffee"))
ok("16分ゆずり、8分返して8分貯まる", (spot(c), spot(y), y["wallet"]), (1, 5, {"saved": 8, "owed": 0}))
ok("後ろに誰もいなければゆずれない", call("solo", YIELD, (c["queueId"], "coffee")), "ERR LINE_MOVED")
l = call("solo", START, ("hurry",)); k = call("solo", INLINE, (l["queueId"], 8, True)); h = k["helpers"]
ok("次は過去の自分が一言つきで出す", [(x["kind"], x["minutes"], x["message"]) for x in h], [("past_self", 8, "coffee")])
l = call("solo", START, ("hurry",)); ok("やり直すと頼みは閉じて分が戻る", (l["wallet"], order(l["queueId"]).count("solo")), ({"saved": 8, "owed": 0}, 1))
for _ in range(3): l = call("lim", START, ("hurry",)); k = call("lim", INLINE, (l["queueId"], 8, True)); call("lim", DEMO, (k["askId"],))
l = call("lim", START, ("hurry",)); k = call("lim", INLINE, (l["queueId"], 8, True))
ok("前借りは20分で止まる", (l["wallet"]["owed"], k["helpers"], k["yielderPlaceId"]), (20, [], None))
ok("サインインなしでは始められない", call("", START, ("hurry",)), "ERR SIGN_IN_REQUIRED")
ok("決まった一言しか残せない", call("solo2", YIELD, (call("solo2", START, ("calm",))["queueId"], "<b>")).startswith('ERR new row for relation "minute_lots" violates'), True)
q, p = queue(["busy"]); ok("本物の列にいる間は試せない", call("busy", START, ("hurry",)), "ERR ALREADY_IN_LINE")

# 同時押し：4人が同時に承諾しても、入れ替わるのは1回だけ
for _ in range(20):
    clear(); us = [f"r{random.random()}" for _ in range(6)]; q, p = queue(us); a = call(us[5], ASK, (p[5], 10, True)); res = []
    ts = [threading.Thread(target=lambda i=i: res.append(call(us[i], ACC, (a, p[i])))) for i in range(4)]
    [t.start() for t in ts]; [t.join() for t in ts]
    if sum(isinstance(r, int) for r in res) != 1 or sorted(order(q)) != sorted(us): ok("同時の承諾", res, "1回だけ")
ok("同時の承諾20回、分の合計は変わらない", total(), 0)
# でたらめな操作を続けても、分の合計と間の人の順番が保たれるか
random.seed(1); us = [f"u{i}" for i in range(12)]; done = 0; bad = 0
for _ in range(60):
    clear(); random.shuffle(us); q, p = queue(us)
    for _ in range(4):
        i = random.randrange(1, 12); a = call(us[i], ASK, (p[i], random.randint(2, 22), random.random() < .5))
        if str(a).startswith("ERR"): continue
        if random.random() < .5: call(random.choice(us), GIFT, (token(a), random.randint(1, 9)))
        before = order(q); j = random.randrange(12); r = call(us[j], ACC, (a, p[j])); after = order(q)
        if isinstance(r, int): done += 1; bad += [u for u in before if u not in (us[i], us[j])] != [u for u in after if u not in (us[i], us[j])] or sum(x != y for x, y in zip(before, after)) != 2
        elif random.random() < .5: call(us[i], CLOSE, (a,))
        bad += total() != 0
ok(f"でたらめ操作で{done}回の入れ替え、違反0", bad, 0)
print("失敗", sum(fails), "/", len(fails)); sys.exit(any(fails))
