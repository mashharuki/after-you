import { writeFileSync } from 'node:fs';
import { createDocument } from 'zod-openapi';
import { ApiError, Ask, OpenAskBody } from './index.ts';

const json = (schema: typeof Ask | typeof ApiError, description: string) => ({
  description,
  content: { 'application/json': { schema } },
});

const doc = createDocument({
  openapi: '3.1.0',
  info: { title: 'After You API', version: '1.0.0' },
  servers: [{ url: '/api/v1' }],
  security: [{ userToken: [] }],
  components: { securitySchemes: { userToken: { type: 'http', scheme: 'bearer' } } },
  paths: {
    '/asks': {
      post: {
        operationId: 'openAsk',
        requestBody: { required: true, content: { 'application/json': { schema: OpenAskBody } } },
        responses: {
          '201': json(Ask, '頼みを作った'),
          '400': json(ApiError, '入力の誤り'),
          '401': json(ApiError, 'サインインが必要'),
        },
      },
    },
  },
});
writeFileSync(new URL('../openapi.json', import.meta.url), `${JSON.stringify(doc, null, 2)}\n`);
