import React, { useState, useEffect } from 'react';
import { Trophy, User, Zap, Target, LogIn } from 'lucide-react';
import { supabase, signInWithGoogle, getSessionUser } from '../lib/supabase';
import type { UserProfile } from '../lib/mappers';

interface OnboardingViewProps {
  onComplete: (user: UserProfile) => void;
}

const COACH_EMAIL = 'luis.zaldivar98@gmail.com';

const OnboardingView: React.FC<OnboardingViewProps> = ({ onComplete }) => {
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [mainGoal, setMainGoal] = useState('');
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    const check = async () => {
      const user = await getSessionUser();
      if (user) {
        setUserId(user.id);
        setEmail(user.email || '');
        setStep(2);
      }
    };
    void check();
  }, []);

  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    setLoginError('');
    try {
      await signInWithGoogle();
      // Redirige a Google; al volver, App carga la sesión.
    } catch (error: unknown) {
      console.error('Login failed:', error);
      const message = error instanceof Error ? error.message : 'No se pudo iniciar sesión.';
      if (message.toLowerCase().includes('provider')) {
        setLoginError('Google no está habilitado en Supabase Auth → Providers.');
      } else if (!import.meta.env.VITE_SUPABASE_URL) {
        setLoginError('Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env.local');
      } else {
        setLoginError(message);
      }
      setIsLoggingIn(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError('');

    const user = (await getSessionUser()) || (userId ? { id: userId, email } : null);
    if (!user?.id || !email || !username || !mainGoal) return;

    const role = email.toLowerCase() === COACH_EMAIL ? 'coach' : 'athlete';
    const row = {
      id: user.id,
      email,
      username,
      main_goal: mainGoal,
      role,
    };

    const { data, error } = await supabase
      .from('profiles')
      .upsert(row)
      .select('*')
      .single();

    if (error) {
      console.error('Error saving profile:', error);
      setSaveError(error.message);
      return;
    }

    onComplete({
      uid: data.id,
      email: data.email,
      username: data.username,
      mainGoal: data.main_goal,
      role: data.role,
      createdAt: data.created_at,
    });
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950 flex items-center justify-center p-4 overflow-hidden">
      <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-orange-600/20 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-96 h-96 bg-indigo-600/20 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="w-full max-w-md relative z-10 animate-in fade-in zoom-in duration-500">
        <div className="text-center mb-10">
          <div className="bg-orange-600 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-orange-600/40 rotate-3">
            <Trophy className="text-white w-8 h-8" />
          </div>
          <h1 className="text-4xl font-black text-white tracking-tighter italic uppercase">
            {step === 0 ? 'Bienvenido Atleta' : 'Tu Identidad'}
          </h1>
          <p className="text-slate-400 mt-2 font-medium">
            {step === 0
              ? 'Inicia sesión para entrar al box digital.'
              : 'Dinos quién eres y qué quieres lograr en el box.'}
          </p>
        </div>

        <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-8 rounded-[2.5rem] shadow-3xl">
          {step === 0 ? (
            <div className="space-y-6 animate-in slide-in-from-bottom duration-300">
              <button
                onClick={handleGoogleLogin}
                disabled={isLoggingIn}
                className="w-full bg-white text-slate-950 py-5 rounded-2xl font-black text-lg uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-orange-500 hover:text-white transition-all shadow-xl active:scale-95 group disabled:opacity-50"
              >
                {isLoggingIn ? (
                  <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-slate-950 group-hover:border-white"></div>
                ) : (
                  <>
                    <LogIn className="w-6 h-6" />
                    Entrar con Google
                  </>
                )}
              </button>
              {loginError && (
                <p className="text-center text-sm text-red-400 font-medium leading-snug">{loginError}</p>
              )}
              <p className="text-center text-[10px] text-slate-600 font-bold uppercase tracking-tight">
                Usa tu cuenta de Gmail · Supabase Auth · http://localhost:3000
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6 animate-in slide-in-from-right duration-300">
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 ml-1">
                  Nombre de Usuario (Atleta)
                </label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
                  <input
                    type="text"
                    required
                    placeholder="Ej: KillerBurpee99"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-4 pl-12 pr-4 text-white placeholder:text-slate-700 outline-none focus:ring-2 focus:ring-orange-500 transition-all font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 ml-1 flex items-center gap-2">
                  <Target size={12} /> Objetivos Claros en el Gym
                </label>
                <textarea
                  required
                  placeholder="Ej: Bajar 5kg, lograr mi primer Muscle Up..."
                  value={mainGoal}
                  onChange={(e) => setMainGoal(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-4 px-5 text-white placeholder:text-slate-700 outline-none focus:ring-2 focus:ring-orange-500 transition-all font-medium h-24 resize-none"
                />
              </div>

              {saveError && (
                <p className="text-center text-sm text-red-400 font-medium">{saveError}</p>
              )}

              <button
                type="submit"
                disabled={!username || !mainGoal}
                className="w-full bg-white text-slate-950 py-5 rounded-2xl font-black text-lg uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-orange-500 hover:text-white transition-all shadow-xl active:scale-95 group disabled:opacity-50"
              >
                ¡A DARLE DURO!
                <Zap className="w-6 h-6" />
              </button>
            </form>
          )}

          <p className="text-center text-[10px] text-slate-600 font-bold uppercase tracking-tight mt-6">
            {step === 0 ? 'Paso 1 de 2' : 'Paso 2 de 2'} — <span className="text-orange-900">#NoTeAblandes</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default OnboardingView;
