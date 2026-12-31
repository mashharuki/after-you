import { writeFileSync } from 'node:fs';
import { z } from 'zod';
import { createDocument } from 'zod-openapi';
import {
  ApiError,
  Ask,
  AskOfferBody,
  Deal,
  FindOffersBody,
  FoundOffers,
  Line,
  MyDeal,
  OpenAskBody,
  PostOfferBody,
  Spots,
  StartDemoBody,
  YieldBody,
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
        requestBody: body(YieldBody),
        responses: { '200': json(Line, 'ゆずった後の列'), ...errors },
      },
    },
    '/asks': {
      post: {
        operationId: 'openAsk',
        summary: '急いでいると頼む。過去の自分が払い、足りなければ未来の自分から借りられる',
        requestBody: body(OpenAskBody),
        responses: { '201': json(Ask, '頼みと、分を出してくれた自分'), ...errors },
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
        summary: '頼むのをやめる。集まった分は元に戻る',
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
        summary: '条件を選んでマッチする。お礼の分は押さえるだけで、まだ渡さない',
        requestParams: id,
        requestBody: body(AskOfferBody),
        responses: { '201': json(Deal, 'マッチした約束'), ...errors },
      },
    },
    '/offers/{id}/cancel': {
      post: {
        operationId: 'cancelOffer',
        summary: '条件を取り下げるか、マッチを取り消す。押さえた分は元に戻る',
        requestParams: id,
        responses: { '200': json(Deal, '取り消した約束'), ...errors },
      },
    },
    '/matches/{id}/met': {
      post: {
        operationId: 'confirmMeeting',
        summary: '「会えた・入れ替わった」。2人とも押すとお礼の分が動く',
        requestParams: id,
        responses: { '200': json(Deal, '約束の今'), ...errors },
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
