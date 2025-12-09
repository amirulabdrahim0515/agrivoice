export enum AppMode {
  LIVE_VOICE = 'LIVE_VOICE',
  CROP_VISION = 'CROP_VISION',
  SEARCH_ADVICE = 'SEARCH_ADVICE'
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}

export interface SearchResult {
  text: string;
  groundingChunks?: GroundingChunk[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  image?: string;
  sources?: GroundingChunk[];
}
