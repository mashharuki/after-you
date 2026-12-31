import type { Lang } from '../lang';
import { en } from './en';
import { type Copy, ja } from './ja';

export type { Copy };
export const COPIES: Record<Lang, Copy> = { ja, en };
