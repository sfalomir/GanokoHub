<script lang="ts">
  import { onMount } from 'svelte';
  import { app } from './lib/app.svelte';
  import Navigation from './components/Navigation.svelte';
  import OnboardingView from './views/OnboardingView.svelte';
  import HomeView from './views/HomeView.svelte';
  import ScoreboardView from './views/ScoreboardView.svelte';
  import PRView from './views/PRView.svelte';
  import CommunityView from './views/CommunityView.svelte';
  import AttendanceView from './views/AttendanceView.svelte';
  import AdminView from './views/AdminView.svelte';

  onMount(() => app.init());

  const path = $derived(app.route.split('?')[0] || '/');
</script>

{#if app.isInitializing}
  <div class="min-h-screen bg-slate-950 flex items-center justify-center">
    <div class="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-orange-500"></div>
  </div>
{:else if !app.user && app.isAuthReady}
  <OnboardingView
    onComplete={(profile) => {
      app.user = profile;
      void app.refreshData();
    }}
  />
{:else}
  <div class="min-h-screen pb-20 md:pb-0 md:pl-20">
    <Navigation />
    <main class="max-w-4xl mx-auto p-4 md:p-8">
      {#if path === '/' || path === ''}
        <HomeView />
      {:else if path === '/scoreboard'}
        <ScoreboardView />
      {:else if path === '/prs'}
        <PRView />
      {:else if path === '/community'}
        <CommunityView />
      {:else if path === '/attendance'}
        <AttendanceView />
      {:else if path === '/admin'}
        {#if app.user?.role === 'coach'}
          <AdminView />
        {:else}
          <HomeView />
        {/if}
      {:else}
        <HomeView />
      {/if}
    </main>
  </div>
{/if}
