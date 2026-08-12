<script lang="ts">
  import { Trophy, Timer, Plus, Check } from '@lucide/svelte';
  import { app } from '../lib/app.svelte';
  import { supabase, getSessionUser } from '../lib/supabase';

  let showModal = $state(false);
  let score = $state('');
  let notes = $state('');
  let rx = $state(true);
  let isSubmitting = $state(false);
  let saveSuccess = $state(false);

  const wod = $derived(app.currentWod);
  const username = $derived(app.user?.username || '');
  const filtered = $derived(app.scores.filter((s) => s.wodId === wod?.id));

  async function handleSubmit(e: Event) {
    e.preventDefault();
    const user = await getSessionUser();
    if (!user || !wod) return;
    isSubmitting = true;
    const { error } = await supabase.from('scores').insert({
      wod_id: wod.id,
      user_id: user.id,
      user_name: username,
      score,
      notes,
      rx,
      date: new Date().toISOString().split('T')[0],
    });
    isSubmitting = false;
    if (error) {
      console.error(error);
      return;
    }
    saveSuccess = true;
    setTimeout(() => {
      saveSuccess = false;
      showModal = false;
      score = '';
      notes = '';
      rx = true;
    }, 1200);
  }
</script>

<div class="space-y-6">
  <div class="flex justify-between items-center">
    <h1 class="text-3xl font-black text-white flex items-center gap-3">
      <Trophy class="text-orange-500 w-8 h-8" /> Scoreboard
    </h1>
    <button
      type="button"
      onclick={() => (showModal = true)}
      class="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2"
    >
      <Plus size={20} /> Log Score
    </button>
  </div>

  <div class="bg-slate-800 rounded-3xl border border-slate-700 p-6">
    {#if wod}
      <div class="flex items-center gap-4 mb-6 pb-6 border-b border-slate-700">
        <Timer class="text-orange-500" />
        <div>
          <h2 class="text-xl font-black text-white uppercase italic">{wod.title}</h2>
          <span class="text-xs text-slate-500 font-bold uppercase">{wod.type} · {wod.date}</span>
        </div>
      </div>
    {:else}
      <div class="text-center py-4 text-slate-500 font-bold italic">No hay WOD activo para hoy.</div>
    {/if}

    <div class="space-y-3">
      {#if filtered.length === 0}
        <div class="text-center py-8 text-slate-500 italic">Aún no hay resultados.</div>
      {:else}
        {#each filtered as s}
          <div class="flex items-center justify-between p-4 bg-slate-900 rounded-2xl border border-slate-800/50">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-orange-600/10 flex items-center justify-center font-black text-orange-500">
                {s.userName.charAt(0).toUpperCase()}
              </div>
              <div>
                <p class="font-bold text-white text-sm">{s.userName}</p>
                <p class="text-xs text-slate-500 italic">"{s.notes}"</p>
              </div>
            </div>
            <div class="text-right">
              <p class="text-xl font-black text-white">{s.score}</p>
              <span class={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase ${s.rx ? 'bg-orange-600 text-white' : 'bg-slate-700 text-slate-400'}`}>
                {s.rx ? 'RX' : 'Scaled'}
              </span>
            </div>
          </div>
        {/each}
      {/if}
    </div>
  </div>
</div>

{#if showModal}
  <div class="fixed inset-0 z-[60] bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
    <div class="bg-slate-800 w-full max-w-md rounded-[2.5rem] border border-slate-700 overflow-hidden">
      <div class="p-8 bg-orange-600">
        <h3 class="text-2xl font-black text-white uppercase italic">Log Workout</h3>
        <p class="text-white/80 text-xs font-bold uppercase">Registra tu marca, {username}</p>
      </div>
      <form onsubmit={handleSubmit} class="p-8 space-y-6">
        <input
          required
          bind:value={score}
          placeholder="Ej: 15+5"
          class="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 text-white font-bold text-lg outline-none focus:ring-2 focus:ring-orange-500"
        />
        <textarea
          bind:value={notes}
          placeholder="Notas del WOD..."
          class="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 text-white h-28 resize-none outline-none focus:ring-2 focus:ring-orange-500"
        ></textarea>
        <div class="flex gap-4">
          <button type="button" onclick={() => (rx = true)} class={`flex-1 py-4 rounded-2xl font-black border ${rx ? 'bg-orange-600 border-orange-500 text-white' : 'bg-slate-950 border-slate-800 text-slate-600'}`}>
            {#if rx}<Check size={16} class="inline" />{/if} RX
          </button>
          <button type="button" onclick={() => (rx = false)} class={`flex-1 py-4 rounded-2xl font-black border ${!rx ? 'bg-orange-600 border-orange-500 text-white' : 'bg-slate-950 border-slate-800 text-slate-600'}`}>
            SCALED
          </button>
        </div>
        <div class="flex gap-3">
          {#if saveSuccess}
            <div class="flex-1 bg-green-600 text-white py-4 rounded-2xl font-black text-center">¡Score Guardado!</div>
          {:else}
            <button type="button" onclick={() => (showModal = false)} class="flex-1 py-4 rounded-2xl font-black text-slate-500">Cancelar</button>
            <button type="submit" disabled={isSubmitting || !score} class="flex-[2] bg-white text-slate-950 py-4 rounded-2xl font-black disabled:opacity-50">
              {isSubmitting ? '...' : 'Guardar'}
            </button>
          {/if}
        </div>
      </form>
    </div>
  </div>
{/if}
