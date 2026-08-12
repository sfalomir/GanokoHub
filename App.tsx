import React, { useState, useMemo, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navigation from './components/Navigation';
import HomeView from './views/HomeView';
import ScoreboardView from './views/ScoreboardView';
import PRView from './views/PRView';
import CommunityView from './views/CommunityView';
import AttendanceView from './views/AttendanceView';
import AdminView from './views/AdminView';
import OnboardingView from './views/OnboardingView';
import { WOD, ScoreEntry, PRRecord, AttendanceRecord, CommunityPost, Goal } from './types';
import { supabase } from './lib/supabase';
import {
  UserProfile,
  mapProfile,
  mapWod,
  mapScore,
  mapPr,
  mapAttendance,
  mapPost,
  mapGoal,
} from './lib/mappers';

const COACH_EMAIL = 'luis.zaldivar98@gmail.com';

const App: React.FC = () => {
  const todayStr = new Date().toLocaleDateString('en-CA');

  const [user, setUser] = useState<UserProfile | null>(null);
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isAuthReady, setIsAuthReady] = useState(false);

  const [wods, setWods] = useState<WOD[]>([]);
  const [scores, setScores] = useState<ScoreEntry[]>([]);
  const [prs, setPrs] = useState<PRRecord[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);

  useEffect(() => {
    let mounted = true;

    const loadProfile = async (uid: string) => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', uid)
        .maybeSingle();

      if (!mounted) return;

      if (error) {
        console.error('Error loading profile:', error);
        setUser(null);
        return;
      }

      if (!data) {
        setUser(null);
        return;
      }

      let profile = mapProfile(data);

      if (profile.email.toLowerCase() === COACH_EMAIL && profile.role !== 'coach') {
        const { error: updateError } = await supabase
          .from('profiles')
          .update({ role: 'coach' })
          .eq('id', uid);
        if (updateError) console.error('Error updating coach role:', updateError);
        profile = { ...profile, role: 'coach' };
      }

      setUser(profile);
    };

    const init = async () => {
      const { data } = await supabase.auth.getSession();
      const uid = data.session?.user?.id ?? null;
      setSessionUserId(uid);
      if (uid) await loadProfile(uid);
      else setUser(null);
      if (mounted) {
        setIsAuthReady(true);
        setIsInitializing(false);
      }
    };

    init();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      const uid = session?.user?.id ?? null;
      setSessionUserId(uid);
      if (uid) {
        void loadProfile(uid);
      } else {
        setUser(null);
      }
      setIsAuthReady(true);
      setIsInitializing(false);
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isAuthReady || !sessionUserId) return;

    let cancelled = false;

    const refreshAll = async () => {
      const [wodsRes, scoresRes, attendanceRes, postsRes] = await Promise.all([
        supabase.from('wods').select('*'),
        supabase.from('scores').select('*').order('date', { ascending: false }),
        supabase.from('attendance').select('*'),
        supabase.from('posts').select('*').order('timestamp', { ascending: false }),
      ]);

      if (cancelled) return;

      if (wodsRes.data) setWods(wodsRes.data.map((r) => mapWod(r)));
      if (scoresRes.data) setScores(scoresRes.data.map((r) => mapScore(r)));
      if (attendanceRes.data) setAttendance(attendanceRes.data.map((r) => mapAttendance(r)));
      if (postsRes.data) setPosts(postsRes.data.map((r) => mapPost(r)));

      if (user?.uid) {
        const [prsRes, goalsRes] = await Promise.all([
          supabase.from('prs').select('*').eq('user_id', user.uid),
          supabase.from('goals').select('*').eq('user_id', user.uid),
        ]);
        if (cancelled) return;
        if (prsRes.data) setPrs(prsRes.data.map((r) => mapPr(r)));
        if (goalsRes.data) setGoals(goalsRes.data.map((r) => mapGoal(r)));
      }
    };

    void refreshAll();

    const channel = supabase
      .channel('ganoko-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'wods' }, () => void refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'scores' }, () => void refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance' }, () => void refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, () => void refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'prs' }, () => void refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'goals' }, () => void refreshAll())
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [isAuthReady, sessionUserId, user?.uid]);

  const currentWod = useMemo(() => {
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();

    return wods.find((wod) => {
      if (wod.date !== todayStr) return false;
      const [h, m] = wod.scheduledTime.split(':').map(Number);
      const publishTime = h * 60 + m;
      return currentTime >= publishTime;
    });
  }, [wods, todayStr]);

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (!user && isAuthReady) {
    return <OnboardingView onComplete={(profile) => setUser(profile)} />;
  }

  return (
    <HashRouter>
      <div className="min-h-screen pb-20 md:pb-0 md:pl-20">
        <Navigation user={user} />
        <main className="max-w-4xl mx-auto p-4 md:p-8">
          <Routes>
            <Route
              path="/"
              element={
                <HomeView
                  wod={currentWod}
                  attendance={attendance}
                  username={user?.username || ''}
                  mainGoal={user?.mainGoal || ''}
                />
              }
            />
            <Route
              path="/scoreboard"
              element={
                <ScoreboardView
                  wod={currentWod}
                  scores={scores}
                  username={user?.username || ''}
                />
              }
            />
            <Route
              path="/prs"
              element={<PRView prs={prs} scores={scores} username={user?.username || ''} />}
            />
            <Route
              path="/community"
              element={
                <CommunityView posts={posts} goals={goals} username={user?.username || ''} />
              }
            />
            <Route
              path="/attendance"
              element={<AttendanceView attendance={attendance} username={user?.username || ''} />}
            />
            <Route
              path="/admin"
              element={
                user?.role === 'coach' ? (
                  <AdminView scores={scores} attendance={attendance} wods={wods} />
                ) : (
                  <Navigate to="/" />
                )
              }
            />
          </Routes>
        </main>
      </div>
    </HashRouter>
  );
};

export default App;
