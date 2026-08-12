<script lang="ts">
  import { Trophy, User, Zap, Target, LogIn } from '@lucide/svelte';
  import { supabase, signInWithGoogle, getSessionUser } from '../lib/supabase';
  import type { UserProfile } from '../lib/mappers';

  let {
    onComplete,
  }: {
    onComplete: (user: UserProfile) => void;
  } = $props();

  const COACH_EMAIL = 'luis.zaldivar98@gmail.com';

  let step = $state(0);
  let email = $state('');
  let username = $state('');
  let mainGoal = $state('');
  let userId = $state<string | null>(null);
  let isLoggingIn = $state(false);
  let loginError = $state('');
  let saveError = $state('');

  $effect(() => {
    void getSessionUser().then((user) => {
      if (user) {
        userId = user.id;
        email = user.email || '';
        step = 2;
      }
    });
  });

  async function handleGoogleLogin() {
    isLoggingIn = true;
    loginError = '';
    try {
      await signInWithGoogle();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'No se pudo iniciar sesión.';
      if (!import.meta.env.VITE_SUPABASE_URL) {
        loginError = 'Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env.local';
      } else {
        loginError = message;
      }
      isLoggingIn = false;
    }
  }

  async function handleSubmit(e: Event) {
    e.preventDefault();
    saveError = '';
    const user = (await getSessionUser()) || (userId ? { id: userId, email } : null);
    if (!user?.id || !email || !username || !mainGoal) return;

    const role = email.toLowerCase() === COACH_EMAIL ? 'coach' : 'athlete';
    const { data, error } = await supabase
      .from('profiles')
      .upsert({
        id: user.id,
        email,
        username,
        main_goal: mainGoal,
        role,
      })
      .select('*')
      .single();

    if (error) {
      saveError = error.message;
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
  }
</script>

<div class="fixed inset-0 z-[100] bg-slate-950 flex items-center justify-center p-4 overflow-hidden">
  <div class="absolute top-[-10%] right-[-10%] w-96 h-96 bg-orange-600/20 rounded-full blur-[120px] pointer-events-none"></div>
  <div class="absolute bottom-[-10%] left-[-10%] w-96 h-96 bg-indigo-600/20 rounded-full blur-[120px] pointer-events-none"></div>

  <div class="w-full max-w-md relative z-10">
    <div class="text-center mb-10">
      <div class="bg-orange-600 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-orange-600/40 rotate-3">
        <Trophy class="text-white w-8 h-8" />
      </div>
      <h1 class="text-4xl font-black text-white tracking-tighter italic uppercase">
        {step === 0 ? 'Bienvenido Atleta' : 'Tu Identidad'}
      </h1>
      <p class="text-slate-400 mt-2 font-medium">
        {step === 0
          ? 'Inicia sesión para entrar al box digital.'
          : 'Dinos quién eres y qué quieres lograr en el box.'}
      </p>
    </div>

    <div class="bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-8 rounded-[2.5rem]">
      {#if step === 0}
        <div class="space-y-6">
          <button
            type="button"
            onclick={handleGoogleLogin}
            disabled={isLoggingIn}
            class="w-full bg-white text-slate-950 py-5 rounded-2xl font-black text-lg uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-orange-500 hover:text-white transition-all disabled:opacity-50"
          >
            {#if isLoggingIn}
              <div class="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-slate-950"></div>
            {:else}
              <LogIn class="w-6 h-6" />
              Entrar con Google
            {/if}
          </button>
          {#if loginError}
            <p class="text-center text-sm text-red-400 font-medium">{loginError}</p>
          {/if}
          <p class="text-center text-[10px] text-slate-600 font-bold uppercase">
            Supabase Auth · http://localhost:3000
          </p>
        </div>
      {:else}
        <form onsubmit={handleSubmit} class="space-y-6">
          <div>
            <label class="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 ml-1" for="username"
              >Nombre de Usuario</label
            >
            <div class="relative">
              <User class="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
              <input
                id="username"
                type="text"
                required
                placeholder="Ej: KillerBurpee99"
                bind:value={username}
                class="w-full bg-slate-950 border border-slate-800 rounded-2xl py-4 pl-12 pr-4 text-white outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>
          <div>
            <label class="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 ml-1 flex items-center gap-2">
              <Target size={12} /> Objetivos
            </label>
            <textarea
              required
              placeholder="Ej: Bajar 5kg, primer Muscle Up..."
              bind:value={mainGoal}
              class="w-full bg-slate-950 border border-slate-800 rounded-2xl py-4 px-5 text-white outline-none focus:ring-2 focus:ring-orange-500 h-24 resize-none"
            ></textarea>
          </div>
          {#if saveError}
            <p class="text-center text-sm text-red-400">{saveError}</p>
          {/if}
          <button
            type="submit"
            disabled={!username || !mainGoal}
            class="w-full bg-white text-slate-950 py-5 rounded-2xl font-black text-lg uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-orange-500 hover:text-white disabled:opacity-50"
          >
            ¡A DARLE DURO!
            <Zap class="w-6 h-6" />
          </button>
        </form>
      {/if}
    </div>
  </div>
</div>
