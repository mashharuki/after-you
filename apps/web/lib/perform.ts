import { acceptAsk, closeAsk, openAsk, startDemo, yieldPlace } from '@after-you/api-client';
import { canRetry, explain } from './client';
import { type Command, giversOf, type Scene, type StoryEvent } from './story';

const lookAround = () =>
  new Promise((done) => setTimeout(done, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : 1_300));

async function meet(): Promise<Scene> {
  const { data: line } = await startDemo({ body: { scene: 'hurry' }, throwOnError: true });
  const { data: ask } = await openAsk({
    body: { queueId: line.queueId },
    throwOnError: true,
  });
  const [first, ...rest] = giversOf(ask.helpers, new Date());
  if (first && ask.yielderPlaceId)
    return {
      phase: 'met',
      line,
      askId: ask.askId,
      yielderId: ask.yielderPlaceId,
      thanks: ask.thanks,
      givers: [first, ...rest],
    };
  await closeAsk({ path: { id: ask.askId }, throwOnError: true });
  return { phase: 'short', line, missing: ask.missing };
}

async function next(command: Command, retryWith: (command: Command) => void): Promise<Scene> {
  switch (command.do) {
    case 'hurry': {
      const [scene] = await Promise.all([meet(), lookAround()]);
      return scene;
    }
    case 'accept': {
      const { line: before, askId, yielderId, thanks, givers } = command.met;
      const { data: after } = await acceptAsk({ path: { id: askId }, throwOnError: true });
      return { phase: 'arrived', before, after, yielderId, thanks, givers };
    }
    case 'wait':
      await closeAsk({ path: { id: command.met.askId }, throwOnError: true });
      return { phase: 'busyDay', wallet: command.met.line.wallet };
    case 'yield': {
      const { message } = command;
      const before = command.before ?? (await startDemo({ body: { scene: 'calm' }, throwOnError: true })).data;
      retryWith({ ...command, before });
      const { data: after } = await yieldPlace({ path: { id: before.queueId }, body: { message }, throwOnError: true });
      return { phase: 'yielded', before, after, message };
    }
  }
}

export async function perform(command: Command): Promise<StoryEvent> {
  let retry = command;
  try {
    const scene = await next(command, (again) => {
      retry = again;
    });
    return { type: 'finished', scene };
  } catch (error) {
    const note = explain(error);
    return { type: 'failed', note, retry: canRetry(note) ? retry : null };
  }
}
