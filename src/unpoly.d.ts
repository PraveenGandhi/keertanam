export {};

declare module 'unpoly';

interface UpConfig {
  followSelectors: string[];
  noFollowSelectors: string[];
  preloadSelectors: string[];
  submitSelectors: string[];
}

interface Up {
  link: { config: UpConfig };
  form: { config: UpConfig };
  on: (event: string, callback: (...args: unknown[]) => void) => void;
  off: (event: string, callback: (...args: unknown[]) => void) => void;
}

declare global {
  interface Window {
    up: Up;
  }
}
