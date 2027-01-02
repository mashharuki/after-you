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

D = 100_000  # 0.10 USDC。金額はどこでも100万分の1 USDC の整数で持つ
def queue(users, realm="real", thanks=5 * D):
    """前にいた列を全員が抜け、新しい列に順に並ぶ。全員が thanks でゆずる"""
    db.execute("update places set status='left' where status='waiting'")
    q = db.execute("insert into queues(name,realm,owner_id) values('t',%s,'o') returning id", (realm,)).fetchone()[0]
    return q, [db.execute("insert into places(queue_id,user_id,slot,thanks) values(%s,%s,%s,%s) returning id", (q, u, i + 1, thanks)).fetchone()[0] for i, u in enumerate(users)]
def order(q): return [r[0] for r in db.execute("select user_id from places where queue_id=%s and status='waiting' order by slot", (q,))]
def left(u, realm="real", source="yielded"): return db.execute("select coalesce(sum(amount_left),0)::int from usdc_lots where owner_id=%s and realm=%s and source=%s", (u, realm, source)).fetchone()[0]
minted = 0
def earn(user, amount, days=0, message=None, realm="real"):
    """days 日前にゆずって貯めたことにする"""
    global minted; minted += amount
    db.execute("insert into usdc_lots(owner_id,realm,source,amount,amount_left,message_key,earned_at) values(%s,%s,'yielded',%s,%s,%s,now()-make_interval(days=>%s))", (user, realm, amount, amount, message, days))
# アプリが渡したお試しと、上の earn で足した分を差し引く。残りはいつも 0
def total(): return db.execute("select ((select coalesce(sum(amount_left),0) from usdc_lots)+(select coalesce(sum(c.amount),0) from contributions c join asks a on a.id=c.ask_id where a.status='open')-(select coalesce(sum(amount),0) from usdc_lots where source='trial'))::bigint").fetchone()[0] - minted
def token(a): return db.execute("select share_token from asks where id=%s", (a,)).fetchone()[0]
fails = []
def ok(name, got, want):
    print(("ok   " if got == want else "NG   ") + name, "" if got == want else f"got={got} want={want}"); fails.append(got != want)
ASK, ACC, GIFT, CLOSE = "select open_ask(%s,%s)", "select accept_ask(%s,%s)", "select gift_usdc(%s,%s)", "select close_ask(%s)::text"
START, INLINE, DEMO, YIELD = "select start_demo(%s)", "select ask_in_line(%s)", "select accept_by_demo(%s)", "select yield_in_demo(%s,%s)"
def spot(line): return [x["me"] for x in line["people"]].index(True)
def ids(line): return [x["placeId"] for x in line["people"]]
def give_way(user, message="coffee"): return call(user, YIELD, (call(user, START, ("calm",))["queueId"], message))

def test_two_people_swap_and_nobody_else_moves():
    earn("f", 8 * D); q, p = queue(list("abcdef")); a = call("f", ASK, (p[5], 8 * D))
    ok("ゆずる人が決めた 0.50 で前へ", call("b", ACC, (a, p[1])), 5 * D)
    ok("間の人は動かない", order(q), list("afcdeb"))
    ok("ゆずった人に 0.50、余りは戻る", (left("b"), left("f")), (5 * D, 3 * D))
    ok("同じ頼みは2度使えない", call("c", ACC, (a, p[2])), "ERR ASK_CLOSED")
    ok("合計は変わらない", total(), 0)

def test_accepting_needs_enough_usdc_and_your_own_place():
    earn("poor", 3 * D); q, p = queue(["x", "y", "z", "poor"]); a = call("poor", ASK, (p[3], 5 * D))
    ok("足りないと入れ替わらない", (call("x", ACC, (a, p[0])), order(q)), ("ERR NOT_ENOUGH_USDC", ["x", "y", "z", "poor"]))
    ok("他人の場所では承諾できない", call("z", ACC, (a, p[0])), "ERR NOT_YOUR_PLACE")
    db.execute("update places set thanks = null where id = %s", (p[0],)); ok("ゆずる額を決めていない人とは入れ替わらない", call("x", ACC, (a, p[0])), "ERR NOBODY_CAN_YIELD")
    db.execute("update places set thanks = 0 where id = %s", (p[1],)); ok("お礼なしなら全額戻る", (call("y", ACC, (a, p[1])), left("poor"), left("y")), (0, 3 * D, 0))

def test_changing_your_mind_returns_the_usdc():
    earn("mind", 8 * D); q, p = queue(["x", "new", "mind"]); a = call("mind", ASK, (p[2], 5 * D))
    taken = left("mind"); call("mind", CLOSE, (a,)); ok("やめたら 0.50 が戻る", (taken, left("mind")), (3 * D, 8 * D))
    ok("終わった頼みは、もう一度やめても増えない", (call("mind", CLOSE, (a,)), left("mind")), ("ERR ASK_CLOSED", 8 * D))

def test_oldest_usdc_is_spent_first():
    earn("old", 2 * D, 3); earn("old", 4 * D, 14)
    q, p = queue(["x", "y", "old"]); call("old", ASK, (p[2], 5 * D))
    ok("古い束から使う", [tuple(r) for r in db.execute("select extract(day from now() - earned_at)::int, amount_left from usdc_lots where owner_id='old' order by earned_at")], [(14, 0), (3, D)])

def test_friends_send_only_usdc_they_earned():
    earn("kind", 8 * D); call("newbie", FIND, ("", None, False)); earn("need", D)
    q, p = queue(["x", "need"]); a = call("need", ASK, (p[1], 5 * D))
    ok("お試しの分は送れない", (left("newbie", source="trial"), call("newbie", GIFT, (token(a), 2 * D))), (10 * D, "ERR NO_USDC"))
    ok("自分には送れない", call("need", GIFT, (token(a), 2 * D)), "ERR OWN_ASK")
    ok("友だちが必要な分だけ送れる", call("kind", GIFT, (token(a), 9 * D)), 4 * D)
    ok("届いた分で前に出る", call("x", ACC, (a, p[0])), 5 * D); ok("合計は変わらない", total(), 0)

def test_simulated_usdc_stays_in_simulated_lines():
    earn("both", 8 * D); ok("模擬の財布は別", left("both", "demo"), 0)
    l = call("both", START, ("hurry",)); k = call("both", INLINE, (l["queueId"],))
    ok("本物の分は模擬の列で使えない", (k["missing"], k["yielderPlaceId"], call("both", DEMO, (k["askId"],))), (5 * D, None, "ERR NOBODY_CAN_YIELD"))
    y = give_way("both"); ok("模擬の列で貯めた分は、本物の財布に入らない", (y["wallet"]["saved"], left("both")), (5 * D, 8 * D))
    q, p = queue(["x", "both"]); a = call("both", ASK, (p[1], 20 * D)); ok("本物の列では、本物の分だけを押さえる", (left("both"), left("both", "demo")), (0, 5 * D))

def test_giving_up_a_place_saves_all_the_thanks():
    c = call("saver", START, ("calm",)); ok("急いでいない日は2番目で始まり、お礼が先に分かる", (spot(c), c["thanks"], c["wallet"]), (1, 5 * D, {"saved": 0, "trial": 0}))
    y = call("saver", YIELD, (c["queueId"], "cheer")); ok("お礼の全額が貯まる", (spot(y), y["wallet"]), (5, {"saved": 5 * D, "trial": 0}))
    ok("一言と一緒に残る", db.execute("select amount, message_key from usdc_lots where owner_id='saver'").fetchall(), [(5 * D, "cheer")])
    ok("返事が届かず同じ列でもう一度頼んでも、同じ結果が返り、1度しか貯まらない", (call("saver", YIELD, (c["queueId"], "cheer")), left("saver", "demo")), (y, 5 * D))
    give_way("saver"); ok("新しい列でゆずれば、また貯まる", left("saver", "demo"), 10 * D)
    h = call("saver", START, ("hurry",)); ok("後ろに誰もいなければゆずれない", call("saver", YIELD, (h["queueId"], "coffee")), "ERR LINE_MOVED"); ok("合計は変わらない", total(), 0)

def test_giving_up_a_place_cancels_your_own_request():
    earn("pal", 9 * D); earn("two", 3 * D); earn("late", 5 * D); q, p = queue(["x", "two", "late"])
    a = call("two", ASK, (p[1], 5 * D)); ok("友だちも出す", call("pal", GIFT, (token(a), 9 * D)), 2 * D)
    b = call("late", ASK, (p[2], 5 * D)); ok("頼んでいる途中でもゆずれる", call("two", ACC, (b, p[1])), 5 * D)
    ok("自分の頼みは終わり、出した分も戻る", (call("x", ACC, (a, p[0])), left("two")), ("ERR ASK_CLOSED", 8 * D))
    ok("友だちの分は友だちに戻る", left("pal"), 9 * D); ok("合計は変わらない", total(), 0)

def test_wallets_and_inner_functions_are_private():
    earn("rich", 4 * D); earn("y", 5 * D); q, p = queue(["x", "y"]); a = call("y", ASK, (p[1], 5 * D))
    ok("内側の関数は直接呼べない", [call("y", f"select private.{f}")[:21] for f in (f"swap('{a}','{p[0]}')", "earn('y','real',100000)", "welcome('y')")], ["ERR permission denied"] * 3)
    ok("他人の財布は見えない", [call(u, "select count(*) from usdc_lots where owner_id='rich'") for u in ("x", "rich")], [0, 1])
    ok("自分の財布も、書き換えられない", call("rich", "update usdc_lots set amount_left = 1 returning 1")[:21], "ERR permission denied")

def test_the_first_visit_meets_the_past_self():
    give_way("solo"); l = call("solo", START, ("hurry",)); ok("急ぐ日は6番目で始まる", (spot(l), len(l["people"]), l["thanks"]), (5, 6, None))
    ok("他の人の名前もIDも返さない", {k for x in l["people"] for k in x}, {"placeId", "me"})
    k = call("solo", INLINE, (l["queueId"],))
    ok("過去の自分が、残した一言つきで全額を出す", ([(x["kind"], x["amount"], x["message"]) for x in k["helpers"]], k["thanks"], k["missing"], k["yielderPlaceId"]), ([("past_self", 5 * D, "coffee")], 5 * D, 0, l["people"][1]["placeId"]))
    ok("続けて2度は頼めない", call("solo", INLINE, (l["queueId"],)), "ERR ALREADY_ASKING")
    m = call("solo", DEMO, (k["askId"],)); was = ids(l)
    ok("2番目の人とだけ入れ替わる", (ids(m), m["wallet"]), ([was[0], was[5], was[2], was[3], was[4], was[1]], {"saved": 0, "trial": 0}))
    give_way("solo"); l = call("solo", START, ("hurry",)); call("solo", INLINE, (l["queueId"],)); l = call("solo", START, ("hurry",))
    ok("やり直すと頼みは閉じて USDC が戻る", (l["wallet"]["saved"], order(l["queueId"]).count("solo")), (5 * D, 1)); ok("合計は変わらない", total(), 0)

def test_a_hurried_person_without_usdc_learns_how_much_is_missing():
    l = call("broke", START, ("hurry",)); k = call("broke", INLINE, (l["queueId"],))
    ok("足りない額が分かり、だれも動かない", (k["helpers"], k["missing"], k["yielderPlaceId"]), ([], 5 * D, None))
    call("broke", FIND, ("", None, False)); l = call("broke", START, ("hurry",))
    ok("お試しの分は、物語の列では使わない", (l["wallet"], call("broke", INLINE, (l["queueId"],))["missing"]), ({"saved": 0, "trial": 10 * D}, 5 * D))

def test_solo_lines_belong_to_one_signed_in_person():
    give_way("mine"); l = call("mine", START, ("hurry",)); k = call("mine", INLINE, (l["queueId"],))
    ok("他人の列では頼めない", call("a", INLINE, (l["queueId"],)), "ERR NOT_IN_LINE")
    ok("他人は進められない", call("a", DEMO, (k["askId"],)), "ERR ASK_CLOSED")
    ok("サインインなしでは始められない", call("", START, ("hurry",)), "ERR SIGN_IN_REQUIRED")
    ok("決まった一言しか残せない", give_way("mine", "<b>").startswith('ERR new row for relation "usdc_lots" violates'), True)
    queue(["busy"]); ok("本物の列にいる間は試せない", call("busy", START, ("hurry",)), "ERR ALREADY_IN_LINE")

def test_only_one_of_four_simultaneous_accepts_wins():
    bad = []
    for _ in range(20):
        us = [f"r{random.random()}" for _ in range(6)]; earn(us[5], 5 * D); q, p = queue(us); a = call(us[5], ASK, (p[5], 5 * D)); res = []
        ts = [threading.Thread(target=lambda i=i: res.append(call(us[i], ACC, (a, p[i])))) for i in range(4)]
        [t.start() for t in ts]; [t.join() for t in ts]
        if sum(isinstance(r, int) for r in res) != 1 or sorted(order(q)) != sorted(us): bad.append(res)
    ok("4人が同時に承諾しても入れ替わるのは1回だけ（20回）", bad, []); ok("合計は変わらない", total(), 0)

def test_random_moves_never_create_usdc():
    random.seed(1); us = [f"u{i}" for i in range(12)]; done = 0; bad = 0
    for u in us: earn(u, 20 * D)
    for _ in range(60):
        random.shuffle(us); q, p = queue(us)
        db.execute("update places set thanks = (slot %% 7) * %s where queue_id = %s", (D, q))
        for _ in range(4):
            i = random.randrange(1, 12); a = call(us[i], ASK, (p[i], random.randint(1, 9) * D))
            if str(a).startswith("ERR"): continue
            if random.random() < .5: call(random.choice(us), GIFT, (token(a), random.randint(1, 9) * D))
            before = order(q); j = random.randrange(12); r = call(us[j], ACC, (a, p[j])); after = order(q)
            if isinstance(r, int): done += 1; bad += [u for u in before if u not in (us[i], us[j])] != [u for u in after if u not in (us[i], us[j])] or sum(x != y for x, y in zip(before, after)) != 2
            elif random.random() < .5: call(us[i], CLOSE, (a,))
            bad += total() != 0
    ok(f"でたらめ操作で{done}回の入れ替え、違反0", (done > 20, bad), (True, 0))

POST, FIND, TAKE = "select post_offer(%s,%s,%s,%s,%s,%s,%s,%s)", "select find_offers(%s,%s,%s)", "select ask_offer(%s,%s)"
CODE, RENEW, CANCEL, DEAL = "select enter_code(%s,%s)", "select renew_code(%s)", "select cancel_offer(%s,%s)", "select my_deal()"
WORD = "select leave_message(%s,%s)"
def post(user, spot="kyoto", kind="platform", line="3号車の列", sooner=10, thanks=5 * D, stay=30):
    """条件を出す。目印はいつも、列の先頭、赤い上着"""
    d = call(user, POST, (spot, kind, line, sooner, thanks, stay, "line_front", "red_top"))
    return d["offer"]["offerId"] if isinstance(d, dict) else d
def found(user, query="", kind=None, free=False): return call(user, FIND, (query, kind, free))["offers"]
def real(offers): return [x for x in offers if not x["simulated"]]
def match(asker, offer): return call(asker, TAKE, (offer, "blue_top"))
def wrong(code): return str((int(code) + 1) % 10000).zfill(4)
def swap(asker, host, offer):
    """マッチして、払う人の画面に出た番号を、ゆずる人が入力する"""
    m = match(asker, offer)["match"]; return call(host, CODE, (m["matchId"], m["code"]))
def clear(): db.execute("update offers set status='closed' where status='open' and user_id is not null")

def test_a_waiting_offer_keeps_its_terms():
    d = call("wait1", POST, ("kyoto", "platform", "3号車の列", 10, 5 * D, 30, "line_front", "red_top")); o = d["offer"]
    ok("出した条件がそのまま残る", (d["role"], d["status"], o["spot"]["ja"], o["kind"], o["line"], o["minutesSooner"], o["thanks"], o["simulated"]), ("yielder", "waiting", "京都駅", "platform", "3号車の列", 10, 5 * D, False))
    ok("30分後に終わる", db.execute("select round(extract(epoch from until - created_at) / 60)::int from offers where id=%s", (o["offerId"],)).fetchone()[0], 30)
    ok("同時に2つは出せない", post("wait1"), "ERR DEAL_IN_PROGRESS")
    ok("サインインなしでは出せない", post(""), "ERR SIGN_IN_REQUIRED")
    ok("お金や連絡先は列の説明に書けない", [post(f"bad{i}", line=x)[:34] for i, x in enumerate(("500円で譲ります", "$5 please", "me@example.com", "https://x.example", "09012345678", "3 usdc please", "090-1234-5678", "０９０ １２３４ ５６７８", "(03) 1234.5678", "me＠example.com"))], ["ERR new row for relation \"offers\" "] * 10)
    ok("番線や号車や時刻は書ける", [post(f"fine{i}", spot="sapporo", line=x)[:3] != "ERR" for i, x in enumerate(("2番線 3-4号車", "1-2-3 番窓口", "10:30-11:30 の回", "12/31 10:30 の回"))], [True] * 4)
    ok("取り下げると見えなくなる", (call("wait1", CANCEL, (o["offerId"], None))["status"], real(found("seek1", "京都"))), ("cancelled", []))

def test_offers_are_found_by_place_soonest_first():
    clear(); a, b, c = post("p1", sooner=5), post("p2", sooner=20), post("p3", sooner=12); post("p4", spot="hakata")
    for q in ("京都", " 京都 駅 ", "KYOTO", "きょうと", "ＫＹＯＴＯ"): ok(f"「{q}」で、早くなる順に並ぶ", [x["offerId"] for x in real(found("seek2", q))], [b, c, a])
    ok("記号は文字として探す", found("seek2", "%"), [])
    ok("自分の条件は出ない", [x["offerId"] for x in real(found("p2", "京都"))], [c, a])
    db.execute("update offers set until = now() - interval '1 second' where id=%s", (b,))
    ok("時間切れは出ない", [x["offerId"] for x in real(found("seek2", "京都"))], [c, a])
    ok("時間切れには頼めない", match("seek2", b), "ERR OFFER_GONE")
    ok("時間切れのあとは、また出せる", (call("p2", DEAL)["status"], post("p2")[:3] != "ERR"), ("expired", True))

def test_a_place_is_not_found_inside_another_name():
    clear(); keys = ("kyoto", "tokyo_tower", "disneyland", "skytree", "osaka", "shin_osaka", "usj", "tokyo")
    at = {post(f"at-{k}", spot=k): k for k in keys}
    def places(q): return sorted(at[x["offerId"]] for x in real(found("seek4", q)))
    for q in ("Kyoto", "kyo to", "きょうと"): ok(f"「{q}」で東京タワーは出ない", places(q), ["kyoto"])
    for q, want in (("tokyo tower", ["tokyo_tower"]), ("TokyoTower", ["tokyo_tower"]), ("tower", ["tokyo_tower"]), ("タワー", ["tokyo_tower"]), ("tree", ["skytree"]),
                    ("disney land", ["disneyland"]), ("studios japan", ["usj"]), ("スタジオ", ["usj"]), ("osaka station", ["osaka", "shin_osaka"]), ("大阪", ["osaka", "shin_osaka"]),
                    ("tokyo", ["disneyland", "skytree", "tokyo", "tokyo_tower"]), ("", sorted(keys))): ok(f"「{q}」は今までどおり見つかる", places(q), want)

def test_offers_are_narrowed_by_kind():
    clear(); ids_ = {k: post(f"k-{k}", kind=k) for k in ("platform", "counter", "facility")}
    ok("種類ごとに1件", {k: [x["offerId"] for x in real(found("seek3", "京都", k))] for k in ids_}, {k: [v] for k, v in ids_.items()})
    ok("絞らなければ全部", len(real(found("seek3", "京都"))), 3)
    ok("模擬の条件も絞れる", {x["kind"] for x in found("seek3", "", "facility")}, {"facility"})

def test_the_yielder_sets_the_price():
    clear(); ok("0 から 5.00 まで、0.10 きざみで決められる", [post(f"set{n}", thanks=n)[:3] != "ERR" for n in (0, D, 50 * D)], [True] * 3)
    ok("範囲の外と、きざみの途中は断る", [post(f"odd{n}", thanks=n)[:34] for n in (-D, 51 * D, D + 1, None)], ['ERR new row for relation "offers" '] * 3 + ['ERR null value in column "thanks" '])
    ok("お礼なしの条件だけに絞れる", [x["thanks"] for x in real(found("seekfree", "京都", None, True))], [0])
    o = real(found("seekfree", "京都", None, True))[0]; ok("お礼なしは、だれも払わない", o["pay"], {"helpers": [], "missing": 0})
    h = db.execute("select user_id from offers where id=%s", (o["offerId"],)).fetchone()[0]; d = swap("seekfree", h, o["offerId"]); ok("お礼なしでも入れ替わり、何も動かない", (d["status"], d["wallet"]["saved"], left("seekfree", source="trial")), ("done", 0, 10 * D))
    ok("貯まっていないので、一言も残らない", call(h, WORD, (o["offerId"], "coffee")), "ERR ASK_CLOSED"); ok("合計は変わらない", total(), 0)

def test_an_offer_shows_who_pays_and_never_the_signs():
    clear(); earn("seek4", 2 * D, 3, "cheer"); post("p5", thanks=5 * D); o = real(found("seek4", "京都"))[0]
    ok("いつの自分が払うかと、残した一言が先に分かる。お試しは最後", ([(x["kind"], x["amount"], x.get("message")) for x in o["pay"]["helpers"]], o["pay"]["missing"]), ([("past_self", 2 * D, "cheer"), ("trial", 3 * D, None)], 0))
    ok("頼む前は、名前もIDも目印も見えない", sorted(o), ["kind", "line", "minutesSooner", "offerId", "pay", "simulated", "spot", "thanks", "until"])
    was = left("seek4"), left("seek4", source="trial"); match("seek4", o["offerId"])
    ok("見せたとおりに押さえる", (was, (left("seek4"), left("seek4", source="trial"))), ((2 * D, 10 * D), (0, 7 * D)))
    ok("急ぐ理由を置く場所が無い", db.execute("select count(*) from information_schema.columns where table_schema='public' and column_name ~ 'reason|why|note'").fetchone()[0], 0)

def test_a_short_wallet_cannot_ask():
    clear(); o = post("dear", thanks=13 * D); p = real(found("short", "京都"))[0]["pay"]
    ok("足りない額が、頼む前に分かる", p["missing"], 3 * D)
    ok("足りないと頼めず、何も減らない", (match("short", o), left("short", source="trial"), call("short", DEAL)), ("ERR NOT_ENOUGH_USDC", 10 * D, None))
    ok("断られた条件は残る", len(real(found("short", "京都"))), 1); ok("合計は変わらない", total(), 0)

def test_trial_usdc_arrives_once_and_is_spent_last():
    clear(); [found("fresh") for _ in range(3)]
    ok("何度探しても、お試しは財布ごとに 1.00 だけ", (left("fresh", source="trial"), left("fresh", "demo", "trial")), (10 * D, 10 * D))
    o = post("t1", thanks=10 * D); swap("fresh", "t1", o); found("fresh")
    ok("使い切っても、もう一度はもらえない", left("fresh", source="trial"), 0)
    earn("fresh", 5 * D); m = match("fresh", post("t2", thanks=5 * D)); ok("ゆずって貯めた分を使う", left("fresh"), 0)
    match("direct", post("t3", thanks=5 * D)); ok("探さずに頼んでも、お試しは届く", left("direct", source="trial"), 5 * D)
    ok("条件を出すだけの人にも届く", call("t3", DEAL)["wallet"], {"saved": 0, "trial": 10 * D})

def test_only_the_match_sees_the_signs():
    clear(); o = post("host"); m = match("guest", o); h = call("host", DEAL)
    ok("頼んだ人に、会う場所と相手の目印が見える", (m["role"], m["status"], m["match"]["meet"], m["match"]["partner"]), ("hurrier", "matched", "line_front", "red_top"))
    ok("出した人に、頼んだ人の目印が見える", (h["role"], h["match"]["partner"], h["match"]["mine"]), ("yielder", "blue_top", "red_top"))
    ok("名前も利用者IDも返さない", [u in str(m) + str(h) for u in ("host", "guest")], [False, False])
    ok("ほかの人には見えず、選べない", (call("nosy", DEAL), real(found("nosy", "京都")), match("nosy", o)), (None, [], "ERR OFFER_GONE"))
    ok("ほかの人は進めも取り消しもできない", (call("nosy", CODE, (m["match"]["matchId"], m["match"]["code"])), call("nosy", RENEW, (m["match"]["matchId"],)), call("nosy", CANCEL, (o, m["match"]["matchId"]))), ("ERR ASK_CLOSED",) * 3)
    ok("表は直接読めない", [call("nosy", f"select count(*) from {t}")[:21] for t in ("offers", "matches", "asks")], ["ERR permission denied"] * 3)
    ok("自分の条件には頼めない", match("host2", post("host2")), "ERR DEAL_IN_PROGRESS")
    ok("取り消すと、目印はもう見えない", (call("guest", CANCEL, (o, m["match"]["matchId"]))["match"], call("host", DEAL)["match"]), (None, None))

def test_thanks_move_when_the_yielder_enters_the_code():
    clear(); earn("payer", 3 * D); o = post("taker"); m = match("payer", o)["match"]; k = m["matchId"]; seen = call("taker", DEAL)
    ok("マッチしただけでは、相手に届かない", (left("taker"), left("payer"), left("payer", source="trial")), (0, 0, 8 * D))
    ok("払う人だけに、4桁の番号が見える", (len(m["code"]), m["code"].isdigit(), seen["match"]["code"], m["code"] in str(seen["match"]).replace(k, "")), (4, True, None, False))
    ok("払う人は、自分で成立させられない", (call("payer", CODE, (k, m["code"])), left("taker")), ("ERR ASK_CLOSED", 0))
    ok("届く前に一言は残せない", call("taker", WORD, (o, "coffee")), "ERR ASK_CLOSED")
    b = call("taker", CODE, (k, m["code"])); ok("ゆずる人が番号を入れると、1回で届く", (b["status"], b["wallet"], b["message"], call("payer", DEAL)["status"]), ("done", {"saved": 5 * D, "trial": 10 * D}, None, "done"))
    ok("終わったあとは取り消せず、2度は届かない", (call("payer", CANCEL, (o, k)), call("taker", CODE, (k, m["code"])), call("payer", RENEW, (k,)), left("taker")), ("ERR ASK_CLOSED",) * 3 + (5 * D,))
    ok("合計は変わらない", total(), 0)

def test_wrong_codes_run_out_until_the_payer_makes_a_new_one():
    clear(); o = post("guess"); m = match("shown", o)["match"]; k = m["matchId"]
    ok("まちがいを入れるたびに、残りの回数が減る", [(d["status"], d["match"]["triesLeft"]) for d in (call("guess", CODE, (k, x)) for x in (wrong(m["code"]), "", None, "12345", wrong(m["code"])))], [("matched", n) for n in (4, 3, 2, 1, 0)])
    ok("5回まちがえると、正しい番号でも届かない", (call("guess", CODE, (k, m["code"]))["status"], call("guess", CODE, (k, None))["status"], left("guess")), ("matched", "matched", 0))
    ok("払う人の画面からも、使えない番号は消える", (call("shown", DEAL)["match"]["code"], call("shown", DEAL)["match"]["triesLeft"]), (None, 0))
    ok("ゆずる人は、新しい番号を出せない", call("guess", RENEW, (k,)), "ERR ASK_CLOSED")
    n = call("shown", RENEW, (k,))["match"]; ok("払う人が、新しい番号を出せる", (len(n["code"]), n["triesLeft"]), (4, 5))
    ok("使える番号があるうちは、押しても変わらない", call("shown", RENEW, (k,))["match"]["code"], n["code"])
    ok("新しい番号で届く", (call("guess", CODE, (k, n["code"]))["status"], left("guess")), ("done", 5 * D)); ok("合計は変わらない", total(), 0)

def test_codes_differ_between_matches():
    clear(); o = post("rolls"); codes = []
    for _ in range(40):
        m = match("roller", o)["match"]; codes.append(m["code"]); call("roller", CANCEL, (o, m["matchId"]))
    ok("番号はいつも4桁で、マッチごとに変わる", ({len(c) for c in codes}, len(set(codes)) > 30), ({4}, True))
    m = match("roller", o)["match"]; bad = next(c for c in codes if c != m["code"])
    ok("前のマッチの番号は使えない", call("rolls", CODE, (m["matchId"], bad))["status"], "matched")

def test_a_yielder_leaves_a_message_after_the_thanks_arrive():
    clear(); o = post("host3"); swap("guest3", "host3", o)
    ok("払った人は、一言を付けられない", call("guest3", WORD, (o, "cheer")), "ERR ASK_CLOSED")
    ok("決まった一言だけ", call("host3", WORD, (o, "<b>"))[:36], 'ERR new row for relation "usdc_lots"')
    ok("ゆずった人が、いつかの自分に一言を残す", call("host3", WORD, (o, "coffee"))["message"], "coffee")
    ok("書き換えはできない", call("host3", WORD, (o, "cheer")), "ERR ASK_CLOSED")
    post("other3"); ok("次に急ぐ日、その一言が見える", [x.get("message") for x in real(found("host3", "京都"))[0]["pay"]["helpers"]], ["coffee"])

def test_cancelling_a_match_moves_nothing():
    clear(); earn("shy", 2 * D); found("shy"); was = (left("shy"), left("shy", source="trial"), total()); o = post("calm1")
    m = match("shy", o)["match"]["matchId"]; call("shy", CANCEL, (o, m))
    ok("頼んだ人が取り消すと、貯めた分もお試しも元どおり", (left("shy"), left("shy", source="trial"), total()), was)
    ok("条件はまた選べる", (call("calm1", DEAL)["status"], [x["offerId"] for x in real(found("shy", "京都"))]), ("waiting", [o]))
    n = match("next", o)["match"]; ok("取り消したマッチは、もう進められない", call("calm1", CODE, (m, "0000")), "ERR ASK_CLOSED")
    call("calm1", CANCEL, (o, n["matchId"])); ok("出した人が取り消すと、条件も消える", (call("next", DEAL)["status"], left("next", source="trial"), left("calm1"), real(found("shy", "京都"))), ("cancelled", 10 * D, 0, []))
    a = match("shy", post("calm2")); k = db.execute("select id from asks where id=%s", (a["match"]["matchId"],)).fetchone()[0]
    ok("列の頼みの取り消しでは、マッチを壊せない", (call("shy", CLOSE, (k,)), call("shy", DEAL)["status"]), ("ERR ASK_CLOSED", "matched"))

def test_withdrawing_never_drops_a_match_you_have_not_seen():
    clear(); o = post("stale"); m = match("walker", o)["match"]["matchId"]
    ok("マッチを知らずに取り下げても、約束は残る", (call("stale", CANCEL, (o, None)), call("walker", DEAL)["status"]), ("ERR DEAL_CHANGED", "matched"))
    ok("知ってからなら取り消せる", call("stale", CANCEL, (o, m))["status"], "cancelled")
    o = post("stale"); m = match("walker", o)["match"]["matchId"]; call("walker", CANCEL, (o, m)); n = match("runner", o)["match"]["matchId"]
    ok("前のマッチのつもりで、次の人との約束を壊さない", (call("stale", CANCEL, (o, m)), call("runner", DEAL)["match"]["matchId"]), ("ERR DEAL_CHANGED", n))

def test_simulated_offers_use_only_simulated_usdc():
    clear(); earn("tryout", 9 * D); l = found("tryout"); ok("1人で開いても、模擬と分かる条件がある", ({x["simulated"] for x in l}, len(l) >= 3), ({True}, True))
    ok("お礼なしの条件と、足りない条件も試せる", (any(x["thanks"] == 0 for x in l), any(x["pay"]["missing"] > 0 for x in l)), (True, True))
    o = next(x for x in l if x["thanks"] == 5 * D); ok("本物の分では払えない", [x["kind"] for x in o["pay"]["helpers"]], ["trial"])
    ok("模擬の条件は、本人にしか見えず選べない", (o["offerId"] in [x["offerId"] for x in found("nosy")], match("nosy", o["offerId"])), (False, "ERR OFFER_GONE"))
    d = call("tryout", CODE, (match("tryout", o["offerId"])["match"]["matchId"], None))
    ok("模擬の相手には番号を見せたと伝えるだけで進み、本物の分は減らない", (d["status"], left("tryout"), left("tryout", source="trial"), left("tryout", "demo", "trial")), ("done", 9 * D, 10 * D, 5 * D))
    ok("何度探しても、模擬の条件は増えない", len(found("tryout")), len(l)); ok("合計は変わらない", total(), 0)

def test_leaving_the_story_halfway_returns_the_usdc():
    def halfway():
        """過去の自分に会ったところで、答えずに離れる"""
        return call("drift", INLINE, (call("drift", START, ("hurry",))["queueId"],))
    clear(); give_way("drift"); k = halfway(); zoo = next(x for x in found("drift", "上野動物園") if x["simulated"])
    ok("マケプレで探すと、押さえた分が戻り、過去の自分が払える", ([(x["kind"], x["amount"]) for x in zoo["pay"]["helpers"]], zoo["pay"]["missing"]), ([("past_self", 5 * D), ("trial", 10 * D)], 0))
    ok("離れた物語の頼みは、もう進まない", call("drift", DEMO, (k["askId"],)), "ERR ASK_CLOSED")
    halfway(); ok("探したあとに物語へ寄っても、見せたとおりに頼める", (match("drift", zoo["offerId"])["status"], left("drift", "demo"), left("drift", "demo", "trial")), ("matched", 0, 0))
    earn("inline", 5 * D); q, p = queue(["x", "inline"]); a = call("inline", ASK, (p[1], 5 * D)); found("inline")
    ok("本物の列の頼みは、探しても閉じない", (left("inline"), call("x", ACC, (a, p[0]))), (0, 5 * D)); ok("合計は変わらない", total(), 0)

def test_only_one_of_four_simultaneous_requests_matches():
    bad = []
    for _ in range(10):
        clear(); o = post(f"h{random.random()}"); us = [f"q{random.random()}" for _ in range(4)]; res = []
        ts = [threading.Thread(target=lambda u=u: res.append(match(u, o))) for u in us]
        [t.start() for t in ts]; [t.join() for t in ts]
        if sum(isinstance(r, dict) for r in res) != 1 or sum(left(u, source="trial") for u in us) != sum(left(u, source="trial") > 0 for u in us) * 10 * D - 5 * D: bad.append(res)
    ok("4人が同時に頼んでも、マッチは1人だけ（10回）", bad, []); ok("合計は変わらない", total(), 0)

for name, test in list(globals().items()):
    if name.startswith("test_"): print(name); test()
print("失敗", sum(fails), "/", len(fails)); sys.exit(any(fails))
