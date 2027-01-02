// 手元と CI で画面を試すための、Amplify バックエンドの代役。
// 順番と分は本物の PostgreSQL と PostgREST が動かす。サインインだけがまねごと。
// 必要なもの: psql、Docker、TEST_PG（空にしてよい PostgreSQL の接続先）。after_you_e2e という DB を作り直す
import { execFileSync, spawn } from 'node:child_process';
import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

const PORT = 3101;
const REST_PORT = 3102;
const POSTGREST = 'postgrest/postgrest@sha256:69ce4e101755c94fd8381ba9a1fc69793a1853fb53dc3482a0771da98205dcaa';
const pg = process.env.TEST_PG ?? 'host=localhost user=postgres password=test';
const secret = randomBytes(32).toString('hex');
const password = randomBytes(16).toString('hex');

const psql = (database, ...args) =>
  execFileSync('psql', [`${pg} dbname=${database}`, '-qX', '-v', 'ON_ERROR_STOP=1', ...args], { stdio: 'inherit' });
const migrations = fileURLToPath(new URL('../../migrations/', import.meta.url));
psql('postgres', '-c', 'drop database if exists after_you_e2e with (force)', '-c', 'create database after_you_e2e');
psql(
  'after_you_e2e',
  ...['-v', `password=${password}`, '-f', fileURLToPath(new URL('setup.sql', import.meta.url))],
  ...readdirSync(migrations)
    .sort()
    .flatMap((file) => ['-f', migrations + file]),
);

// Linux 以外の Docker は仮想マシンの中で動き、localhost がこの機械を指さない
const linux = process.platform === 'linux';
const network = linux ? ['--network', 'host'] : ['-p', `127.0.0.1:${REST_PORT}:${REST_PORT}`];
const [host, port] = execFileSync('psql', [`${pg} dbname=postgres`, '-qXAt', '-c', '\\echo :HOST :PORT'], {
  encoding: 'utf8',
})
  .trim()
  .split(' ');
const onThisMachine = host.startsWith('/') || ['localhost', '127.0.0.1', '::1'].includes(host);
const dbHost = onThisMachine ? (linux ? 'localhost' : 'host.docker.internal') : host;

const rest = spawn(
  'docker',
  [
    ...['run', '--rm', ...network, '--name', 'after-you-postgrest'],
    ...['PGRST_DB_URI', 'PGRST_JWT_SECRET', 'PGRST_DB_SCHEMAS', 'PGRST_DB_ANON_ROLE', 'PGRST_SERVER_PORT'].flatMap(
      (name) => ['-e', name],
    ),
    POSTGREST,
  ],
  {
    stdio: ['ignore', 'ignore', 'inherit'],
    env: {
      ...process.env,
      PGRST_DB_URI: `postgres://authenticator:${password}@${dbHost}:${port}/after_you_e2e`,
      PGRST_JWT_SECRET: secret,
      PGRST_DB_SCHEMAS: 'public',
      PGRST_DB_ANON_ROLE: 'anon',
      PGRST_SERVER_PORT: String(REST_PORT),
    },
  },
);
rest.on('exit', (code) => process.exit(code ?? 0));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => rest.kill('SIGTERM'));

// 地図の代役。海の色の上に、東京湾の北側だけを大まかに描く。外の地図には問い合わせない
const LAND = [
  [139.3, 35.95],
  [140.3, 35.95],
  [140.1, 35.66],
  [139.88, 35.64],
  [139.79, 35.65],
  [139.76, 35.58],
  [139.7, 35.45],
  [139.3, 35.4],
];
const MAP_STYLE = {
  version: 8,
  glyphs: `http://127.0.0.1:${PORT}/map/glyphs/{fontstack}/{range}.pbf`,
  sources: {
    land: {
      type: 'geojson',
      attribution: 'Stand-in map',
      data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[...LAND, LAND[0]]] } },
    },
    names: {
      type: 'geojson',
      data: {
        type: 'Feature',
        properties: { name: '東京', 'name:en': 'Tokyo', 'name:ja': '東京' },
        geometry: { type: 'Point', coordinates: [139.745, 35.7] },
      },
    },
  },
  layers: [
    { id: 'sea', type: 'background', paint: { 'background-color': '#b9dcec' } },
    { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': '#f3efe4' } },
    // Amazon の地図と同じ書き方。そのままでは、どの言語の画面でも英語名が出る
    {
      id: 'names',
      type: 'symbol',
      source: 'names',
      layout: { 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']], 'text-font': ['Stand-in'] },
    },
  ],
};

const users = new Map();
const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const tokenFor = (sub) => {
  const exp = Math.floor(Date.now() / 1000) + 900;
  const body = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub, role: 'authenticated', exp })}`;
  return `${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`;
};

const server = createServer(async (req, res) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = Buffer.concat(chunks).toString();
  const send = (status, value, headers = {}) =>
    res
      .writeHead(status, {
        'content-type': 'application/json',
        'access-control-allow-origin': req.headers.origin ?? '*',
        'access-control-allow-credentials': 'true',
        'access-control-allow-headers': req.headers['access-control-request-headers'] ?? '*',
        'access-control-expose-headers': 'X-AmplifyGen3-Set-Session',
        ...headers,
      })
      .end(value === undefined ? '' : JSON.stringify(value));

  const { pathname } = new URL(req.url, `http://localhost:${PORT}`);
  const cookies = req.headers['x-amplifygen3-session'] ?? '';
  const session = [...users.keys()].find((id) => cookies.includes(id));
  const user = users.get(session);

  if (req.method === 'OPTIONS') return send(204);
  if (pathname === '/auth/sign-up/email') {
    const { email, name } = JSON.parse(body);
    const [id, now] = [randomUUID(), new Date()];
    users.set(id, { id, email, name, emailVerified: false, createdAt: now, updatedAt: now });
    const cookie = `__Host-amplifygen3.session_token=${id}; Path=/; HttpOnly; Secure; Max-Age=604800`;
    return send(200, { token: id, user: users.get(id) }, { 'X-AmplifyGen3-Set-Session': JSON.stringify([cookie]) });
  }
  if (pathname === '/auth/get-session')
    return send(200, user ? { user, session: { id: user.id, userId: user.id } } : null);
  if (pathname === '/auth/token')
    return user ? send(200, { token: tokenFor(user.id) }) : send(401, { code: 'UNAUTHORIZED' });
  if (pathname === '/map/style.json') return send(200, MAP_STYLE);
  if (pathname.startsWith('/rest/rpc/')) {
    const { authorization = '' } = req.headers;
    const answer = await fetch(`http://localhost:${REST_PORT}/rpc/${pathname.slice('/rest/rpc/'.length)}`, {
      method: 'POST',
      headers: { authorization, 'content-type': 'application/json' },
      body,
    });
    const text = await answer.text();
    return send(answer.status, text ? JSON.parse(text) : undefined);
  }
  send(404, { code: 'NOT_FOUND' });
});

for (let tries = 0; ; tries++) {
  const up = await fetch(`http://localhost:${REST_PORT}/`).then(
    (answer) => answer.ok,
    () => false,
  );
  if (up) break;
  if (tries > 120) throw new Error('PostgREST did not start');
  await new Promise((done) => setTimeout(done, 500));
}
server.listen(PORT, () => console.log(`ready http://localhost:${PORT}`));
