<script lang="ts">
  import { Home, Trophy, Users, BookOpen, Settings, ClipboardList, LogOut } from '@lucide/svelte';
  import { app } from '../lib/app.svelte';
  import { signOut } from '../lib/supabase';

  const items = $derived([
    { to: '/', icon: Home, label: 'Inicio' },
    { to: '/scoreboard', icon: Trophy, label: 'Scoreboard' },
    { to: '/prs', icon: BookOpen, label: 'Mi Diario' },
    { to: '/community', icon: Users, label: 'Comunidad' },
    { to: '/attendance', icon: ClipboardList, label: 'Asistencia' },
    ...(app.user?.role === 'coach' ? [{ to: '/admin', icon: Settings, label: 'Admin' }] : []),
  ]);

  function isActive(to: string) {
    return app.route === to || (to !== '/' && app.route.startsWith(to));
  }

  async function handleLogout() {
    await signOut();
    await app.applySession(null);
    app.setRoute('/');
  }
</script>

<nav class="fixed bottom-0 left-0 w-full bg-slate-900 border-t border-slate-800 flex justify-around items-center p-2 z-50 md:top-0 md:bottom-auto md:flex-col md:w-20 md:h-full md:border-r md:border-t-0">
  <div class="hidden md:block mb-8 mt-4">
    <div class="bg-orange-600 p-2 rounded-lg shadow-lg shadow-orange-600/20">
      <Trophy class="text-white w-6 h-6" />
    </div>
  </div>
  <div class="flex w-full justify-around md:flex-col md:gap-4 md:items-center">
    {#each items as item}
      <button
        type="button"
        onclick={() => app.setRoute(item.to)}
        class={`flex flex-col items-center p-2 rounded-xl transition-all duration-200 ${
          isActive(item.to)
            ? 'text-orange-500 bg-slate-800 md:bg-orange-500 md:text-white shadow-lg'
            : 'text-slate-400 hover:text-slate-200'
        }`}
      >
        <item.icon class="w-6 h-6" />
        <span class="text-[10px] mt-1 font-medium md:hidden">{item.label}</span>
      </button>
    {/each}
    <button
      type="button"
      onclick={() => void handleLogout()}
      class="flex flex-col items-center p-2 rounded-xl text-slate-400 hover:text-red-500 transition-all duration-200 md:mt-auto md:mb-4"
    >
      <LogOut class="w-6 h-6" />
      <span class="text-[10px] mt-1 font-medium md:hidden">Salir</span>
    </button>
  </div>
</nav>
