import type { ReactNode } from 'react';
import type { Copy } from '@/lib/copy';
import { mySlot, queuesOf, type Scene, waitOf } from '@/lib/story';
import css from '../css/demo.module.css';

const SHORT = 'M-26 58Q-24 32 2 34 28 36 26 72 14 66 12 50-6 56-26 58Z';
const BOB = 'M-25 54Q-20 34 2 34 27 36 27 66L27 96Q14 98 14 52-4 54-25 54Z';

type Look = { coat: string; skin: string; hair: string };

export const LOOKS: Look[] = [
  { coat: '#fff', skin: '#e8b48c', hair: SHORT },
  { coat: '#f58ab0', skin: '#f3c9a5', hair: BOB },
  { coat: '#fff3d1', skin: '#a86f4b', hair: SHORT },
  { coat: '#8fd0c5', skin: '#f3c9a5', hair: BOB },
  { coat: '#fff', skin: '#c98d63', hair: SHORT },
  { coat: '#a98be0', skin: '#e8b48c', hair: BOB },
];
export const MY_LOOK: Look = { coat: '#d92b1f', skin: '#f3c9a5', hair: SHORT };
const GHOST_LOOK: Look = { coat: '#8fb0ff', skin: '#dbe6ff', hair: SHORT };

function Body({ look, ink, hairInk }: { look: Look; ink: string; hairInk: string }) {
  return (
    <>
      <path d="M-15 168V218M15 168V218" stroke={ink} strokeWidth="15" strokeLinecap="round" />
      <path d="M-32 180V122Q-32 90 0 90T32 122V180Z" fill={look.coat} />
      <path d="M8 91Q32 96 32 122V180H16Z" fill="#000" opacity=".13" />
      <g className={css.head}>
        <circle cy="62" r="25" fill={look.skin} />
        <path d={look.hair} fill={hairInk} />
        <circle cx="-14" cy="64" r="2.6" fill="#201a33" />
        <circle cx="-1" cy="64" r="2.6" fill="#201a33" />
        <path d="M-13 73Q-7 78-1 73" fill="none" stroke="#201a33" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </>
  );
}

function Standing({ slot, state, children }: { slot: number; state?: string | false; children: ReactNode }) {
  return (
    <g
      className={css.person}
      data-state={state || undefined}
      style={{ transform: `translate(${150 + slot * 104}px, 0)` }}
    >
      {children}
    </g>
  );
}

const Shadow = () => <ellipse cy="222" rx="34" ry="6" fill="#e0a800" />;

const Label = ({ children }: { children: ReactNode }) => (
  <text className={css.label} y="252">
    {children}
  </text>
);

export function Customer({
  look,
  label,
  ...place
}: {
  look: Look;
  slot: number;
  state?: string | false;
  label?: string | false;
}) {
  return (
    <Standing {...place}>
      <Shadow />
      <Body look={look} ink="#201a33" hairInk="#33203a" />
      {label && <Label>{label}</Label>}
    </Standing>
  );
}

export function Queue({ scene, copy }: { scene: Scene; copy: Copy }) {
  const { before, after } = queuesOf(scene);
  const last = before.people.length - 1;
  // 最初に並んでいた位置がその人の見た目と key になる。動いても、場面が変わっても、同じ人は同じ絵のまま
  const others = before.people.flatMap(({ placeId, me }, first) =>
    me ? [] : [{ placeId, first, slot: after.people.findIndex((person) => person.placeId === placeId) }],
  );
  const yielderId = 'yielderId' in scene ? scene.yielderId : null;
  const askedForHelp = scene.phase === 'calm' || scene.phase === 'yielded';

  return (
    <svg
      className={css.picture}
      viewBox="0 0 720 270"
      role="img"
      aria-label={copy.picture(after.people.length, mySlot(after) + 1)}
    >
      <path d="M0 222H720" stroke="#201a33" strokeWidth="4" />
      <path d="M0 130H84V222H0Z" fill="#fff" />
      <path d="M0 120H94V138H0Z" fill="#201a33" />
      <path d="M0 14H100V40Q87 54 75 40 62 54 50 40 37 54 25 40 12 54 0 40Z" fill="#d92b1f" />
      <path d="M26 92H58V120H26ZM58 98H66Q70 106 58 112" fill="#fff" stroke="#201a33" strokeWidth="4" />
      {others.map(({ placeId, first, slot }) => (
        <Customer
          key={first}
          look={LOOKS[first % LOOKS.length] ?? MY_LOOK}
          slot={slot}
          state={
            (scene.phase === 'met' && placeId === yielderId && 'stepsAside') ||
            (scene.phase === 'searching' && first === 1 && 'turns')
          }
          label={
            (scene.phase === 'arrived' &&
              placeId === yielderId &&
              `+${copy.minutes(waitOf(before) - waitOf(after))}`) ||
            (askedForHelp && first === last && copy.hurried)
          }
        />
      ))}
      {'givers' in scene && (
        <Standing key="ghost" slot={before.people.findIndex(({ placeId }) => placeId === yielderId)}>
          <g className={css.ghost} data-state={scene.phase}>
            <Body look={GHOST_LOOK} ink="#1f4fd8" hairInk="#1f4fd8" />
            <Label>{copy.self(scene.givers[0].when)}</Label>
          </g>
        </Standing>
      )}
      <Customer key="me" look={MY_LOOK} slot={mySlot(after)} label={copy.me} />
    </svg>
  );
}
