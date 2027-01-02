'use client';

import { useToast } from '@astryxdesign/core/Toast';
import { useEffect, useEffectEvent, useReducer, useRef } from 'react';
import { chime, readyToChime } from '@/lib/chime';
import { COPIES } from '@/lib/copy';
import { isNewcomer } from '@/lib/guest';
import type { Lang } from '@/lib/lang';
import {
  isLive,
  type MarketEvent,
  type News,
  newsOf,
  OPENING,
  reduceMarket,
  type Trade,
  type View,
} from '@/lib/market';
import { readyForOffline } from '@/lib/offline';
import { trade } from '@/lib/trade';
import base from '../css/demo.module.css';
import css from '../css/market.module.css';
import { DealView } from './deal';
import { Footer } from './footer';
import { Header } from './header';
import { OfferDetail } from './offer-detail';
import { OfferForm } from './offer-form';
import { OfferSearch } from './offer-search';
import { Press, type Tools } from './press';

/** 相手を待つ間、様子を見に行く間隔 */
const LOOK_EVERY = 5_000;
/** 終わりが分からないときに、見に行くのをやめるまでの時間 */
const GIVE_UP_AFTER = 3_600_000;

export function Market({ lang }: { lang: Lang }) {
  const copy = COPIES[lang];
  const [market, dispatch] = useReducer(reduceMarket, OPENING);
  const { view, status, search, deal } = market;
  const busy = status.kind === 'busy';
  const top = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const popUp = (news: News) =>
    toast({
      body: <b className={css.news}>{copy.market.deal.news[news]}</b>,
      uniqueID: 'news', // 続けて届いたら、新しい知らせに置き換える
      autoHideDuration: 8_000,
    });

  /** 人が押すたびに進む。黙って見に行った返事が、あとから押した結果を上書きしないようにする */
  const turn = useRef(0);
  const pressed = useRef(0);
  /** 聞いた順の番号。先に聞いた古い約束で、あとから聞いた約束を上書きしないようにする */
  const order = useRef({ last: 0, shown: 0 });
  const nextOrder = () => {
    order.current.last += 1;
    return order.current.last;
  };
  /** 聞いたあとに別のことを押していたら、画面は変えずに約束だけを覚える */
  const settle = (event: MarketEvent, asked: number, sent: number) => {
    if (event.type !== 'finished') return;
    const { deal: found } = event.changes;
    const fresh = found !== undefined && sent > order.current.shown;
    if (fresh) order.current.shown = sent;
    if (turn.current === asked) dispatch(event);
    else if (fresh) dispatch({ type: 'learned', deal: found });
  };
  const run = async (command: Trade) => {
    if (busy) return;
    turn.current += 1;
    const asked = turn.current;
    pressed.current = asked;
    const sent = nextOrder();
    dispatch({ type: 'started', trade: command });
    const event = await trade(command);
    // 離れたあとでも、失敗は知らせる。次の返事を待っている間は、そちらを優先する
    if (event.type === 'failed' && pressed.current === asked) dispatch(event);
    else settle(event, asked, sent);
    // マッチと成立は、自分で押して決まった側にも出す。自分でした取り消しは、知らせるまでもない
    const news = event.type === 'finished' && !event.note && newsOf(deal, event.changes.deal);
    if (news === 'matched' || news === 'someoneElse' || news === 'done') popUp(news);
  };

  const open = (next: View) => {
    turn.current += 1;
    dispatch({ type: 'opened', view: next });
  };
  /** 押されていないのに見に行くとき。ボタンを止めず、失敗しても何も言わない */
  const glance = async (command: Trade, asked = turn.current) => {
    const sent = nextOrder();
    settle(await trade(command), asked, sent);
  };

  const arrive = useEffectEvent(() => {
    // 確かめている間に何か押した人には、その結果を見せ続け、進んでいる約束だけを足す
    glance({ do: turn.current === 0 ? 'look' : 'refresh' }, 0);
  });
  useEffect(() => {
    // はじめての人は、最初に押すまでゲストにしない
    isNewcomer().then(
      (newcomer) => {
        if (!newcomer) arrive();
      },
      () => {}, // 続きを先に見せられないだけ。最初に押したときに分かる
    );
    readyForOffline().catch(() => {}); // 保存できなくても、つながっていれば使える
  }, []);

  // スマホの「戻る」で、アプリから出ずに探す画面へ戻れるようにする
  const inside = view.at !== 'search';
  useEffect(() => {
    if (inside && !history.state?.inside) history.pushState({ ...history.state, inside: true }, '');
    if (!inside && history.state?.inside) {
      // 戻る動きは遅れて起きる。先に印を外し、開発モードで2回走っても1つしか戻らないようにする
      history.replaceState({ ...history.state, inside: false }, '');
      history.back();
    }
  }, [inside]);

  // 返事を待つ間に「戻る」を押したら、終わってから戻る。断られた理由や、新しく開いた結果は先に見せる
  const backFrom = useRef<View['at']>(null);
  const back = () => {
    if (busy) backFrom.current = view.at;
    else history.back();
  };
  useEffect(() => {
    if (status.kind === 'busy') return;
    const settled = status.kind === 'ready' && !status.note && backFrom.current === view.at;
    backFrom.current = null;
    if (settled) history.back();
  }, [status, view.at]);

  // 約束が進んだときも、下の方を見ている人に見出しから見せる
  const scene = view.at === 'deal' ? `deal ${deal?.status} ${deal?.match?.matchId}` : view.at;
  const seen = useRef(scene);
  useEffect(() => {
    if (seen.current === scene) return;
    seen.current = scene;
    window.scrollTo(0, 0);
    top.current?.focus({ preventScroll: true });
  }, [scene]);

  // 長いフォームの下で押した人にも、断られた理由が見えるようにする
  const notice = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if ('note' in status && status.note) notice.current?.scrollIntoView({ block: 'nearest' });
  }, [status]);

  const leave = useEffectEvent(() => {
    if (history.state?.inside || !inside) return;
    open({ at: 'search' });
    glance({ do: 'search', ...search }); // 戻ったときに、もう選べない条件を残さない
  });
  const looking = useRef(false);
  /** 相手の動きを見に行く。変わっていなければ何もせず、注意書きと「もう一度」を残す */
  const lookForNews = useEffectEvent(async () => {
    if (document.visibilityState !== 'visible' || view.at !== 'deal' || busy || !isLive(deal) || looking.current)
      return;
    looking.current = true;
    const asked = turn.current;
    const sent = nextOrder();
    const event = await trade({ do: 'refresh' });
    looking.current = false;
    if (event.type !== 'finished' || turn.current !== asked) return;
    const now = event.changes.deal;
    if (JSON.stringify(now) === JSON.stringify(deal)) return;
    settle(event, asked, sent);
    const news = newsOf(deal, now);
    if (!news) return;
    chime();
    popUp(news);
  });
  // 無料枠を使い切らないよう、問い合わせるのは相手を待つ画面を見ている間だけ。
  // 期限が過ぎたかどうかは、端末の時計ではなくサーバーの返事で決める。マッチのあとは、期限が過ぎても会うまで続ける
  const waitingFor =
    view.at === 'deal' && deal && isLive(deal) && !deal.offer.simulated
      ? (deal.match?.matchId ?? deal.offer.offerId)
      : null;
  const until = deal && !deal.match ? deal.offer.until : null;
  useEffect(() => {
    if (!waitingFor) return;
    const end = (until ? Date.parse(until) : Date.now()) + GIVE_UP_AFTER;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const wait = () => {
      if (stopped || Date.now() >= end) return;
      timer = setTimeout(() => lookForNews().finally(wait), LOOK_EVERY);
    };
    wait();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [waitingFor, until]);
  useEffect(() => {
    const onLeave = () => leave();
    const onComeBack = () => lookForNews();
    document.addEventListener('click', readyToChime);
    window.addEventListener('popstate', onLeave);
    document.addEventListener('visibilitychange', onComeBack);
    return () => {
      document.removeEventListener('click', readyToChime);
      window.removeEventListener('popstate', onLeave);
      document.removeEventListener('visibilitychange', onComeBack);
    };
  }, []);

  const tools: Tools = { copy, lang, busy, run };
  const retry = status.kind === 'failed' && status.retry;

  return (
    <main className={base.page}>
      <Header lang={lang} path="/offers" />
      <div ref={top} tabIndex={-1} className={css.view}>
        <div ref={notice} className={css.notice} aria-live="polite">
          {'note' in status && status.note && <p>{copy.notes[status.note]}</p>}
          {retry && <Press tools={tools} label={copy.actions.retry} act={() => run(retry)} />}
        </div>
        <p className={base.pretend}>{copy.pretend}</p>
        {view.at === 'search' && (
          <OfferSearch
            tools={tools}
            market={market}
            open={(offer) => open({ at: 'detail', offer })}
            resume={() => {
              open({ at: 'deal' });
              glance({ do: 'refresh' });
            }}
          />
        )}
        {view.at === 'detail' && (
          <OfferDetail tools={tools} offer={view.offer} gone={status.kind === 'failed' && !status.retry} />
        )}
        {view.at === 'post' && <OfferForm tools={tools} spots={view.spots} />}
        {view.at === 'deal' && deal && <DealView tools={tools} deal={deal} />}
        {inside && (
          <button type="button" className={base.link} onClick={back}>
            {copy.market.back}
          </button>
        )}
      </div>
      {!inside && (
        <p>
          <a className={base.link} href={`/${lang}`}>
            {copy.market.story}
          </a>
        </p>
      )}
      <Footer lang={lang} text={copy.market.footer} />
    </main>
  );
}
