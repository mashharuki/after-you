import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { web } from '@e2e-dev/web';
import { defineConfig, defineService } from 'e2e';

// 画面は localhost、バックエンドは 127.0.0.1 に置く。公開したときと同じく別のサイトになり、SDK がサインインを同じやり方で持つ
const backend = defineService({
  startupTimeout: 120_000,
  async *start({ signal }) {
    const child = spawn('node', ['tests/stand-in/backend.mjs'], { stdio: ['ignore', 'pipe', 'inherit'], signal });
    const stopped = once(child, 'exit');
    const ready = await Promise.race([once(child.stdout, 'data'), stopped.then(() => null)]);
    if (!ready) throw new Error('the stand-in backend stopped before it was ready');
    yield { url: 'http://127.0.0.1:3101' };
    child.kill('SIGTERM');
    await stopped;
  },
});

export default defineConfig({
  services: { backend },
  targets: [
    {
      name: 'phone',
      engine: web({ viewport: { width: 360, height: 740 }, locale: 'en-US' }),
      app: {
        url: 'http://localhost:3100',
        readyUrl: 'http://localhost:3100/en',
        command: {
          executable: 'pnpm',
          args: ['--filter', 'web', 'exec', 'next', 'start', '-p', '{port}'],
          // 画面に埋め込む値は pnpm e2e のビルドで決まる。ここは API が読む分
          env: { AMPLIFY_BACKEND_URL: 'http://127.0.0.1:3101', AMPLIFY_BACKEND_PUBLISHABLE_KEY: 'stand-in' },
        },
      },
    },
  ],
});
