import { writeFileSync } from 'node:fs';
import { z } from 'zod';
import { createDocument } from 'zod-openapi';
import {
  ApiError,
  Ask,
  AskOfferBody,
  CancelOfferBody,
  Deal,
  EnterCodeBody,
  FindOffersBody,
  FoundOffers,
  Line,
  MessageBody,
  MyDeal,
  OpenAskBody,
  PostOfferBody,
  Spots,
  StartDemoBody,
} from './index.ts';

const json = (schema: z.ZodType, description: string) => ({
  description,
  content: { 'application/json': { schema } },
});
const body = (schema: z.ZodType) => ({ required: true, content: { 'application/json': { schema } } });
const errors = {
  '400': json(ApiError, '入力の誤り'),
  '401': json(ApiError, 'サインインが必要'),
  '409': json(ApiError, '今の列ではできない'),
  '503': json(ApiError, 'つながらない'),
};
const id = { path: z.object({ id: z.uuid() }) };

const doc = createDocument({
  openapi: '3.1.0',
  info: { title: 'After You API', version: '1.0.0' },
  servers: [{ url: '/api/v1' }],
  security: [{ userToken: [] }],
  components: { securitySchemes: { userToken: { type: 'http', scheme: 'bearer' } } },
  paths: {
    '/demo': {
      post: {
        operationId: 'startDemo',
        summary: '自分だけの模擬の列に並ぶ。前の模擬の列は閉じる',
        requestBody: body(StartDemoBody),
        responses: { '201': json(Line, '並んだ列'), ...errors },
      },
    },
    '/queues/{id}/yield': {
      post: {
        operationId: 'yieldPlace',
        summary: '模擬の列で、いちばん後ろの急いでいる人にゆずる',
        requestParams: id,
        requestBody: body(MessageBody),
        responses: { '200': json(Line, 'ゆずった後の列'), ...errors },
      },
    },
    '/asks': {
      post: {
        operationId: 'openAsk',
        summary: '急いでいると頼む。過去の自分がお礼を払う。足りなければ、足りない額を返す',
        requestBody: body(OpenAskBody),
        responses: { '201': json(Ask, '頼みと、払ってくれる過去の自分'), ...errors },
      },
    },
    '/asks/{id}/accept': {
      post: {
        operationId: 'acceptAsk',
        summary: '模擬の列で、相手が「いいよ」と答えて入れ替わる',
        requestParams: id,
        responses: { '200': json(Line, '入れ替わった後の列'), ...errors },
      },
    },
    '/asks/{id}/close': {
      post: {
        operationId: 'closeAsk',
        summary: '頼むのをやめる。集まった USDC は元に戻る',
        requestParams: id,
        responses: { '204': { description: 'やめた' }, ...errors },
      },
    },
    '/spots': {
      get: {
        operationId: 'listSpots',
        summary: '条件を出せる駅と施設',
        responses: { '200': json(Spots, '駅と施設'), ...errors },
      },
    },
    '/offers': {
      post: {
        operationId: 'postOffer',
        summary: '待てる人が条件を出す。1人が同時に持てる約束は1つ',
        requestBody: body(PostOfferBody),
        responses: { '201': json(Deal, '出した条件'), ...errors },
      },
    },
    '/offers/search': {
      post: {
        operationId: 'findOffers',
        summary: '駅名や施設名で条件を探す。探した場所を URL に残さないように POST で受ける',
        requestBody: body(FindOffersBody),
        responses: { '200': json(FoundOffers, '早くなる順の条件'), ...errors },
      },
    },
    '/offers/{id}/ask': {
      post: {
        operationId: 'askOffer',
        summary: '条件を選んでマッチする。お礼は押さえるだけで、まだ渡さない',
        requestParams: id,
        requestBody: body(AskOfferBody),
        responses: { '201': json(Deal, 'マッチした約束'), ...errors },
      },
    },
    '/offers/{id}/cancel': {
      post: {
        operationId: 'cancelOffer',
        summary: '条件を取り下げるか、マッチを取り消す。押さえた USDC は元に戻る',
        requestParams: id,
        requestBody: body(CancelOfferBody),
        responses: { '200': json(Deal, '取り消した約束'), ...errors },
      },
    },
    '/offers/{id}/message': {
      post: {
        operationId: 'leaveMessage',
        summary: '届いたお礼に、いつかの自分への一言を付ける。ゆずった人が1回だけ',
        requestParams: id,
        requestBody: body(MessageBody),
        responses: { '200': json(Deal, '一言を付けた約束'), ...errors },
      },
    },
    '/matches/{id}/code': {
      post: {
        operationId: 'enterCode',
        summary: 'ゆずる人が番号を入力する。合えばお礼が動き、違えば残りの回数が減る',
        requestParams: id,
        requestBody: body(EnterCodeBody),
        responses: { '200': json(Deal, '約束の今。番号が違えば matched のまま'), ...errors },
      },
    },
    '/matches/{id}/code/renew': {
      post: {
        operationId: 'renewCode',
        summary: '使えなくなった番号を、払う人が作り直す',
        requestParams: id,
        responses: { '200': json(Deal, '新しい番号の入った約束'), ...errors },
      },
    },
    '/deal': {
      get: {
        operationId: 'myDeal',
        summary: '自分のいちばん新しい約束',
        responses: { '200': json(MyDeal, '約束。無ければ null'), ...errors },
      },
    },
  },
});
writeFileSync(new URL('../openapi.json', import.meta.url), `${JSON.stringify(doc, null, 2)}\n`);
