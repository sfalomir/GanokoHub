
export interface WOD {
  id: string;
  date: string; // YYYY-MM-DD
  scheduledTime: string; // HH:mm
  title: string;
  description: string;
  type: 'AMRAP' | 'For Time' | 'EMOM' | 'Strength';
}

export interface ScoreEntry {
  id: string;
  userName: string;
  userId: string;
  wodId: string;
  score: string;
  notes: string;
  date: string;
  rx: boolean;
}

export interface PRRecord {
  id: string;
  userId: string;
  movement: string;
  weight: number;
  unit: 'kg' | 'lbs';
  date: string;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  userName: string;
  date: string;
  className: string;
}

export interface CommunityPost {
  id: string;
  userId: string;
  userName: string;
  content: string;
  imageUrl?: string;
  likes: number;
  timestamp: string;
}

export interface Goal {
  id: string;
  userId: string;
  text: string;
  completed: boolean;
  category: 'Strength' | 'Skill' | 'Endurance' | 'Other';
  createdAt: string;
}
