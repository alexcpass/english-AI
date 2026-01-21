
export enum LanguageLevel {
  BEGINNER = 'Beginner',
  INTERMEDIATE = 'Intermediate',
  ADVANCED = 'Advanced'
}

export enum Accent {
  AMERICAN = 'American English',
  BRITISH = 'British English'
}

export enum ConversationTopic {
  JOB_INTERVIEW = 'Job Interview',
  TRAVEL = 'Travel',
  CASUAL = 'Casual Chat',
  BUSINESS = 'Business Meeting'
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export interface SessionConfig {
  level: LanguageLevel;
  accent: Accent;
  topic: ConversationTopic;
  contextFileText?: string;
}

export interface RecognitionState {
  isListening: boolean;
  transcript: string;
}
