// Shared client/server limits. Vercel Functions have a finite request body
// ceiling; leave room for base64 encoding and JSON overhead.
export const MAX_AUDIO_BYTES = 3_000_000;
export const AUDIO_STOP_THRESHOLD = 2_900_000;
export const MAX_AUDIO_BASE64 = 4 * Math.ceil(MAX_AUDIO_BYTES / 3);
export const MAX_VOICE_BODY_BYTES = MAX_AUDIO_BASE64 + 32_000;
export const MAX_DICTATION_TEXT = 12_000;
