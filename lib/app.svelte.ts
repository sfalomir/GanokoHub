import { supabase } from './supabase';
import {
  mapAttendance,
  mapGoal,
  mapPost,
  mapPr,
  mapProfile,
  mapScore,
  mapWod,
  type UserProfile,
} from './mappers';
import type {
  AttendanceRecord,
  CommunityPost,
  Goal,
  PRRecord,
  ScoreEntry,
  WOD,
} from '../types';

const COACH_EMAIL = 'luis.zaldivar98@gmail.com';

class AppState {
  user = $state<UserProfile | null>(null);
  sessionUserId = $state<string | null>(null);
  isInitializing = $state(true);
  isAuthReady = $state(false);
  route = $state('/');

  wods = $state<WOD[]>([]);
  scores = $state<ScoreEntry[]>([]);
  prs = $state<PRRecord[]>([]);
  attendance = $state<AttendanceRecord[]>([]);
  posts = $state<CommunityPost[]>([]);
  goals = $state<Goal[]>([]);

  get todayStr() {
    return new Date().toLocaleDateString('en-CA');
  }

  get currentWod() {
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    return this.wods.find((wod) => {
      if (wod.date !== this.todayStr) return false;
      const [h, m] = wod.scheduledTime.split(':').map(Number);
      return currentTime >= h * 60 + m;
    });
  }

  setRoute(path: string) {
    this.route = path;
    if (typeof window !== 'undefined') {
      window.location.hash = path === '/' ? '#/' : `#${path}`;
    }
  }

  syncRouteFromHash() {
    const hash = window.location.hash.replace(/^#/, '') || '/';
    this.route = hash.startsWith('/') ? hash : `/${hash}`;
  }

  async loadProfile(uid: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();

    if (error) {
      console.error('Error loading profile:', error);
      this.user = null;
      return;
    }

    if (!data) {
      this.user = null;
      return;
    }

    let profile = mapProfile(data);
    if (profile.email.toLowerCase() === COACH_EMAIL && profile.role !== 'coach') {
      await supabase.from('profiles').update({ role: 'coach' }).eq('id', uid);
      profile = { ...profile, role: 'coach' };
    }
    this.user = profile;
  }

  async refreshData() {
    const [wodsRes, scoresRes, attendanceRes, postsRes] = await Promise.all([
      supabase.from('wods').select('*'),
      supabase.from('scores').select('*').order('date', { ascending: false }),
      supabase.from('attendance').select('*'),
      supabase.from('posts').select('*').order('timestamp', { ascending: false }),
    ]);

    if (wodsRes.data) this.wods = wodsRes.data.map((r) => mapWod(r));
    if (scoresRes.data) this.scores = scoresRes.data.map((r) => mapScore(r));
    if (attendanceRes.data) this.attendance = attendanceRes.data.map((r) => mapAttendance(r));
    if (postsRes.data) this.posts = postsRes.data.map((r) => mapPost(r));

    if (this.user?.uid) {
      const [prsRes, goalsRes] = await Promise.all([
        supabase.from('prs').select('*').eq('user_id', this.user.uid),
        supabase.from('goals').select('*').eq('user_id', this.user.uid),
      ]);
      if (prsRes.data) this.prs = prsRes.data.map((r) => mapPr(r));
      if (goalsRes.data) this.goals = goalsRes.data.map((r) => mapGoal(r));
    }
  }

  init() {
    this.syncRouteFromHash();
    window.addEventListener('hashchange', () => this.syncRouteFromHash());

    void (async () => {
      const { data } = await supabase.auth.getSession();
      const uid = data.session?.user?.id ?? null;
      this.sessionUserId = uid;
      if (uid) await this.loadProfile(uid);
      else this.user = null;
      this.isAuthReady = true;
      this.isInitializing = false;
      if (uid) await this.refreshData();
    })();

    supabase.auth.onAuthStateChange((_event, session) => {
      const uid = session?.user?.id ?? null;
      this.sessionUserId = uid;
      if (uid) {
        void this.loadProfile(uid).then(() => this.refreshData());
      } else {
        this.user = null;
      }
      this.isAuthReady = true;
      this.isInitializing = false;
    });

    const channel = supabase
      .channel('ganoko-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'wods' }, () => void this.refreshData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'scores' }, () => void this.refreshData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance' }, () => void this.refreshData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, () => void this.refreshData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'prs' }, () => void this.refreshData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'goals' }, () => void this.refreshData())
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }
}

export const app = new AppState();
