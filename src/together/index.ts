import { liveTogether } from './live';
import { local } from './local';
import type { Together } from './types';

const url = import.meta.env.VITE_CONVEX_URL as string | undefined;
export const together: Together = url ? liveTogether(url) : local;
export * from './types';
