
export enum ExerciseCategory {
  WARMUP = 'WARMUP',
  BREATH = 'BREATH',
  SCALES = 'SCALES',
  AGILITY = 'AGILITY',
  POWER = 'POWER'
}

export interface Note {
  note: string;
  duration: number; // in seconds
  frequency: number;
}

export interface ScheduledNote {
  frequency: number;
  startTime: number;
  duration: number;
}

export interface Exercise {
  id: string;
  title: string;
  description: string;
  category: ExerciseCategory;
  difficulty: '初级' | '中级' | '高级';
  durationMinutes: number;
  patternName: string; // Internal identifier for the scale pattern
  tips: string[];
  techniqueGuide: string; // Specific mouth shape or mental focus technique
  instructionVideoUrl?: string; // Placeholder for future video integration
}

export interface AnalysisResult {
  score: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}
