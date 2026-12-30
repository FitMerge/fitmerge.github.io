/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** SHA-256 (hex) of the app owner's Firebase uid; gates owner-only program templates. Set in the deploy workflow. */
  readonly VITE_OWNER_UID_SHA256?: string
}

// Injected at build time via vite `define` — see vite.config.ts.
declare const __BUILD_TIME__: string
/** major.minor from package.json, patch = commit count. Never hardcode this. */
declare const __APP_VERSION__: string
/** Short commit SHA of the deployed build. */
declare const __GIT_SHA__: string
/** Recent commits, newest first, for the About card's "What's new" list. */
declare const __CHANGELOG__: { sha: string; date: string; subject: string }[]
