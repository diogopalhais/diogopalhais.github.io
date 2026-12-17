/// <reference types="astro/client" />
/// <reference path="../.astro/types.d.ts" />

interface ImportMetaEnv {
  /** The visit counter's worker, to run against a local one (lib/visits.ts) */
  readonly PUBLIC_VISITORS_URL?: string;
}

declare global {
  namespace JSX {
    interface IntrinsicElements {
      [elemName: string]: any;
    }
  }
}

export {};
