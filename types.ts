
export interface MatchData {
  opponent: string;
  xg: number;
  date: string;
  result: string;
  score: string;
}

export interface GroundingSource {
  uri: string;
  title: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  mode?: 'fast' | 'deep'; // 新增：标记该消息生成的模式
  sources?: GroundingSource[];
}
