<script lang="ts">
  import { Trophy, User, Zap, Target, Mail, Lock } from '@lucide/svelte';
  import {
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signOut,
    authErrorMessage,
  } from '../lib/supabase';
  import { app } from '../lib/app.svelte';

  let authMode = $state<'login' | 'register'>('login');
  let email = $state('');
  let password = $state('');
  let username = $state('');
  let mainGoal = $state('');
  let isLoggingIn = $state(false);
  let isSavingProfile = $state(false);
  let loginError = $state('');
  let saveError = $state('');

  $effect(() => {
    if (app.authEmail) email = app.authEmail;
  });

  async function handleEmailAuth(e: Event) {
    e.preventDefault();
    if (!email || !password) return;
    isLoggingIn = true;
    loginError = '';
    app.authError = '';
    try {
      if (authMode === 'login') {
        const { session } = await signInWithEmail(email, password);
        await app.applySession(session);
      } else {
        const { session, user } = await signUpWithEmail(email, password);
        if (!session) {
          loginError =
            'Cuenta creada. Confirma el correo o desactiva “Confirm email” en Supabase Auth → Providers → Email para entrar de inmediato.';
          return;
        }
        await app.applySession(session);
        // session ya trae user; si por alguna razón no, usa user del signup
        if (!app.sessionUserId && user) {
          await app.applySession({ user });
        }
      }
    } catch (error: unknown) {
      loginError = authErrorMessage(error);
    } finally {
      isLoggingIn = false;
    }
  }

  async function handleGoogleLogin() {
    isLoggingIn = true;
    loginError = '';
    app.authError = '';
    try {
      await signInWithGoogle();
    } catch (error: unknown) {
      loginError = authErrorMessage(error);
      isLoggingIn = false;
    }
  }

  async function handleProfileSubmit(e: Event) {
    e.preventDefault();
    if (!username.trim() || !mainGoal.trim()) return;
    isSavingProfile = true;
    saveError = '';
    try {
      await app.completeProfile(username, mainGoal);
    } catch (error: unknown) {
      saveError = authErrorMessage(error);
      console.error('completeProfile failed:', error);
    } finally {
      isSavingProfile = false;
    }
  }

  async function handleUseOtherAccount() {
    await signOut();
    await app.applySession(null);
    password = '';
    username = '';
    mainGoal = '';
    loginError = '';
    saveError = '';
  }
</script>

<div class="fixed inset-0 z-[100] bg-slate-950 flex items-center justify-center p-4">
  <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(249,115,22,0.18),_transparent_55%)] pointer-events-none"></div>

  <div class="w-full max-w-md relative z-10">
    <div class="text-center mb-8">
      <div class="inline-flex items-center gap-3 mb-6">
        <div class="bg-orange-600 w-12 h-12 rounded-xl flex items-center justify-center shadow-lg shadow-orange-600/30">
          <Trophy class="text-white w-6 h-6" />
        </div>
        <span class="text-2xl font-black tracking-tight text-white">GanokoHub</span>
      </div>

      {#if app.needsProfile}
        <h1 class="text-3xl font-black text-white tracking-tight">Completa tu perfil</h1>
        <p class="text-slate-400 mt-2 text-sm">
          Sesión activa{app.authEmail ? ` · ${app.authEmail}` : ''}. Define tu nombre y objetivo.
        </p>
      {:else}
        <h1 class="text-3xl font-black text-white tracking-tight">Iniciar sesión</h1>
        <p class="text-slate-400 mt-2 text-sm">
          Entra con correo o Google para usar el box.
        </p>
      {/if}
    </div>

    <div class="bg-slate-900 border border-slate-800 p-8 rounded-3xl shadow-2xl">
      {#if !app.isConfigured || app.authError}
        <p class="text-sm text-amber-400 mb-4 leading-snug">
          {app.authError || 'Configura Supabase en .env.local y reinicia el servidor.'}
        </p>
      {/if}

      {#if app.needsProfile}
        <form onsubmit={handleProfileSubmit} class="space-y-5">
          <div class="flex items-center gap-2 rounded-xl bg-slate-950 border border-slate-800 px-4 py-3 text-sm text-slate-400">
            <Mail class="w-4 h-4 text-orange-500 shrink-0" />
            <span class="truncate">{app.authEmail || 'Cuenta conectada'}</span>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-400 mb-2" for="username">Nombre de usuario</label>
            <div class="relative">
              <User class="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
              <input
                id="username"
                type="text"
                required
                placeholder="Ej: KillerBurpee99"
                bind:value={username}
                class="w-full bg-slate-950 border border-slate-800 rounded-xl py-3.5 pl-12 pr-4 text-white outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-400 mb-2" for="goal">
              <span class="inline-flex items-center gap-1"><Target size={12} /> Tu objetivo en el gym</span>
            </label>
            <textarea
              id="goal"
              required
              placeholder="Ej: Bajar 5kg, primer Muscle Up..."
              bind:value={mainGoal}
              class="w-full bg-slate-950 border border-slate-800 rounded-xl py-3.5 px-4 text-white outline-none focus:ring-2 focus:ring-orange-500 h-24 resize-none"
            ></textarea>
          </div>

          {#if saveError}
            <p class="text-center text-sm text-red-400 font-medium leading-snug">{saveError}</p>
          {/if}

          <button
            type="submit"
            disabled={isSavingProfile || !username.trim() || !mainGoal.trim()}
            class="w-full bg-orange-600 hover:bg-orange-500 text-white py-4 rounded-xl font-bold text-base flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
          >
            {#if isSavingProfile}
              Entrando al box…
            {:else}
              Entrar al box
              <Zap class="w-5 h-5" />
            {/if}
          </button>

          <button
            type="button"
            onclick={handleUseOtherAccount}
            class="w-full text-sm text-slate-500 hover:text-slate-300 py-2"
          >
            Usar otra cuenta
          </button>
        </form>
      {:else}
        <div class="space-y-5">
          <div class="flex bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onclick={() => (authMode = 'login')}
              class={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-colors ${authMode === 'login' ? 'bg-orange-600 text-white' : 'text-slate-400'}`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onclick={() => (authMode = 'register')}
              class={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-colors ${authMode === 'register' ? 'bg-orange-600 text-white' : 'text-slate-400'}`}
            >
              Crear cuenta
            </button>
          </div>

          <form onsubmit={handleEmailAuth} class="space-y-4">
            <div>
              <label class="block text-xs font-bold text-slate-400 mb-2" for="login-email">Correo</label>
              <div class="relative">
                <Mail class="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
                <input
                  id="login-email"
                  type="email"
                  required
                  autocomplete="email"
                  placeholder="tu@correo.com"
                  bind:value={email}
                  class="w-full bg-slate-950 border border-slate-800 rounded-xl py-3.5 pl-12 pr-4 text-white outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-400 mb-2" for="login-password">Contraseña</label>
              <div class="relative">
                <Lock class="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
                <input
                  id="login-password"
                  type="password"
                  required
                  minlength="6"
                  autocomplete={authMode === 'login' ? 'current-password' : 'new-password'}
                  placeholder="Mínimo 6 caracteres"
                  bind:value={password}
                  class="w-full bg-slate-950 border border-slate-800 rounded-xl py-3.5 pl-12 pr-4 text-white outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn || !email || !password || !app.isConfigured}
              class="w-full bg-orange-600 hover:bg-orange-500 text-white py-4 rounded-xl font-bold text-base disabled:opacity-50 transition-colors"
            >
              {#if isLoggingIn}
                Conectando…
              {:else}
                {authMode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
              {/if}
            </button>
          </form>

          <div class="flex items-center gap-3 text-slate-600 text-xs font-bold uppercase tracking-widest">
            <div class="flex-1 h-px bg-slate-800"></div>
            o
            <div class="flex-1 h-px bg-slate-800"></div>
          </div>

          <button
            type="button"
            onclick={handleGoogleLogin}
            disabled={isLoggingIn || !app.isConfigured}
            class="w-full bg-white hover:bg-slate-100 text-slate-900 py-4 rounded-xl font-bold text-base flex items-center justify-center gap-3 transition-all disabled:opacity-50 border border-slate-200"
          >
            {#if isLoggingIn}
              <div class="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-slate-900"></div>
            {:else}
              <svg class="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continuar con Google
            {/if}
          </button>

          {#if loginError}
            <p class="text-center text-sm text-red-400 font-medium leading-snug">{loginError}</p>
          {/if}
        </div>
      {/if}
    </div>
  </div>
</div>
