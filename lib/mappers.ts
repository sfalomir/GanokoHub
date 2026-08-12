import type {
  AttendanceRecord,
  CommunityPost,
  Goal,
  PRRecord,
  ScoreEntry,
  WOD,
} from '../types';

export interface UserProfile {
  uid: string;
  email: string;
  username: string;
  mainGoal: string;
  role: 'coach' | 'athlete';
  createdAt: string;
}

export function mapProfile(row: Record<string, unknown>): UserProfile {
  return {
    uid: String(row.id),
    email: String(row.email ?? ''),
    username: String(row.username ?? ''),
    mainGoal: String(row.main_goal ?? ''),
    role: (row.role as 'coach' | 'athlete') || 'athlete',
    createdAt: String(row.created_at ?? ''),
  };
}

export function mapWod(row: Record<string, unknown>): WOD {
  return {
    id: String(row.id),
    date: String(row.date),
    scheduledTime: String(row.scheduled_time),
    title: String(row.title),
    description: String(row.description),
    type: row.type as WOD['type'],
  };
}

export function mapScore(row: Record<string, unknown>): ScoreEntry {
  return {
    id: String(row.id),
    wodId: String(row.wod_id),
    userId: String(row.user_id),
    userName: String(row.user_name),
    score: String(row.score),
    notes: String(row.notes ?? ''),
    date: String(row.date),
    rx: Boolean(row.rx),
  };
}

export function mapPr(row: Record<string, unknown>): PRRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    movement: String(row.movement),
    weight: Number(row.weight),
    unit: row.unit as PRRecord['unit'],
    date: String(row.date),
  };
}

export function mapAttendance(row: Record<string, unknown>): AttendanceRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    userName: String(row.user_name),
    date: String(row.date),
    className: String(row.class_name),
  };
}

export function mapPost(row: Record<string, unknown>): CommunityPost {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    userName: String(row.user_name),
    content: String(row.content ?? ''),
    imageUrl: row.image_url ? String(row.image_url) : undefined,
    likes: Number(row.likes ?? 0),
    timestamp: String(row.timestamp),
  };
}

export function mapGoal(row: Record<string, unknown>): Goal {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    text: String(row.text),
    completed: Boolean(row.completed),
    category: row.category as Goal['category'],
    createdAt: String(row.created_at),
  };
}
