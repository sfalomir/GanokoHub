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
  authEmail = $state<string | null>(null);
  isInitializing = $state(true);
  isAuthReady = $state(false);
  authError = $state('');
  route = $state('/');

  wods = $state<WOD[]>([]);
  scores = $state<ScoreEntry[]>([]);
  prs = $state<PRRecord[]>([]);
  attendance = $state<AttendanceRecord[]>([]);
  posts = $state<CommunityPost[]>([]);
  goals = $state<Goal[]>([]);

  get isConfigured() {
    return Boolean(
      import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
    );
  }

  /** Sesión de Auth activa, pero sin perfil en `profiles` */
  get needsProfile() {
    return Boolean(this.sessionUserId && !this.user);
  }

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
      this.authError = error.message.includes('relation')
        ? 'Falta correr la migración SQL en Supabase (supabase/migrations/001_init.sql).'
        : error.message;
      this.user = null;
      return null;
    }

    if (!data) {
      this.user = null;
      return null;
    }

    let profile = mapProfile(data);
    if (profile.email.toLowerCase() === COACH_EMAIL && profile.role !== 'coach') {
      await supabase.from('profiles').update({ role: 'coach' }).eq('id', uid);
      profile = { ...profile, role: 'coach' };
    }
    this.user = profile;
    this.authError = '';
    return profile;
  }

  async applySession(session: { user?: { id: string; email?: string | null } } | null) {
    const uid = session?.user?.id ?? null;
    this.sessionUserId = uid;
    this.authEmail = session?.user?.email ?? null;

    if (uid) {
      await this.loadProfile(uid);
      if (this.user) await this.refreshData();
    } else {
      this.user = null;
      this.wods = [];
      this.scores = [];
      this.prs = [];
      this.attendance = [];
      this.posts = [];
      this.goals = [];
    }

    this.isAuthReady = true;
    this.isInitializing = false;
  }

  async completeProfile(username: string, mainGoal: string) {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;

    const authUser = authData.user;
    if (!authUser) {
      throw new Error('No hay sesión activa en Supabase. Vuelve a iniciar sesión.');
    }

    const email = authUser.email || this.authEmail;
    if (!email) {
      throw new Error('La cuenta no tiene email. Usa correo/contraseña o Google.');
    }

    this.sessionUserId = authUser.id;
    this.authEmail = email;

    const role = email.toLowerCase() === COACH_EMAIL ? 'coach' : 'athlete';
    const payload = {
      id: authUser.id,
      email,
      username: username.trim(),
      main_goal: mainGoal.trim(),
      role,
    };

    // Insert primero; si ya existe, update
    let { data, error } = await supabase
      .from('profiles')
      .insert(payload)
      .select('*')
      .single();

    if (error?.code === '23505') {
      ({ data, error } = await supabase
        .from('profiles')
        .update({
          email: payload.email,
          username: payload.username,
          main_goal: payload.main_goal,
          role: payload.role,
        })
        .eq('id', authUser.id)
        .select('*')
        .single());
    }

    if (error) throw error;
    if (!data) throw new Error('No se pudo guardar el perfil.');

    this.user = mapProfile(data);
    try {
      await this.refreshData();
    } catch (e) {
      console.error('refreshData after profile:', e);
    }
    this.setRoute('/');
    return this.user;
  }

  async refreshData() {
    if (!this.sessionUserId) return;

    const [wodsRes, scoresRes, attendanceRes, postsRes] = await Promise.all([
      supabase.from('wods').select('*'),
      supabase.from('scores').select('*').order('date', { ascending: false }),
      supabase.from('attendance').select('*'),
      supabase.from('posts').select('*').order('timestamp', { ascending: false }),
    ]);

    if (wodsRes.error) console.error(wodsRes.error);
    if (scoresRes.error) console.error(scoresRes.error);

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

    if (!this.isConfigured) {
      this.authError = 'Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY en .env.local';
      this.isAuthReady = true;
      this.isInitializing = false;
      return () => {};
    }

    void (async () => {
      const { data, error } = await supabase.auth.getSession();
      if (error) {
        console.error(error);
        this.authError = error.message;
      }
      await this.applySession(data.session);
    })();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      // Evita race conditions con getSession en el cliente de Supabase
      setTimeout(() => {
        void this.applySession(session);
      }, 0);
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
      authListener.subscription.unsubscribe();
      void supabase.removeChannel(channel);
    };
  }
}

export const app = new AppState();
