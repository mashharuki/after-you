import { expect, test } from 'e2e';

test('the API refuses callers who are not signed in', async ({ request }) => {
  const missing = await request.post('/api/v1/demo', { json: { scene: 'hurry' } });
  expect([missing.status, await missing.json()]).toEqual([401, { code: 'SIGN_IN_REQUIRED' }]);
  const forged = await request.post('/api/v1/demo', {
    json: { scene: 'hurry' },
    headers: { authorization: 'Bearer made-up' },
  });
  expect(forged.status).toBe(401);
});

test('the API refuses input outside the contract', async ({ request }) => {
  const headers = { authorization: 'Bearer any' };
  const wrong = await Promise.all([
    request.post('/api/v1/demo', { json: { scene: 'party' }, headers }),
    request.post('/api/v1/asks', { json: { queueId: 'x' }, headers }),
    request.post('/api/v1/asks/not-an-id/accept', { headers }),
    request.post(`/api/v1/offers/${crypto.randomUUID()}/message`, { json: { message: 'my own words' }, headers }),
    request.post(`/api/v1/matches/${crypto.randomUUID()}/code`, { json: { code: '12a4' }, headers }),
  ]);
  expect(wrong.map(({ status }) => status)).toEqual([400, 400, 400, 400, 400]);
});
