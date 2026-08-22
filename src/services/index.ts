/* ============================================================================
   JARVIS — Service registry
   Single import surface for the app. Replacing a mock with a real backend is a
   one-line change here, provided the new implementation satisfies the contract
   in `./types`.
   ========================================================================== */

export { mockAIService as ai, DEMO_COMMANDS } from './mockAIService';
export { mockVoiceService as voice } from './mockVoiceService';
export { mockGestureService as gesture, GESTURE_LABEL, GESTURE_ACTION } from './mockGestureService';
export { mockVisionService as vision } from './mockVisionService';
export { mockSystemService as system } from './mockSystemService';
export { mockMemoryService as memory } from './mockMemoryService';
export { mockMusicService as music } from './mockMusicService';
export type * from './types';
