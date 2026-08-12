<script lang="ts">
  import { BookOpen, Plus, History, TrendingUp, Dumbbell, Award } from '@lucide/svelte';
  import { app } from '../lib/app.svelte';
  import { supabase, getSessionUser } from '../lib/supabase';

  let activeTab = $state<'benchmarks' | 'history'>('benchmarks');
  let movement = $state('');
  let weight = $state('');
  let unit = $state<'kg' | 'lbs'>('kg');
  let searchTerm = $state('');
  let isSubmitting = $state(false);

  const myScores = $derived(
    app.scores
      .filter((s) => s.userId === app.user?.uid)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  );

  const filteredPrs = $derived(
    app.prs.filter((pr) => pr.movement.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const displayMovement = $derived.by(() => {
    const exact = app.prs.find((p) => p.movement.toLowerCase() === searchTerm.toLowerCase());
    if (exact) return exact.movement;
    if (filteredPrs.length > 0 && searchTerm) return filteredPrs[0].movement;
    return app.prs[0]?.movement || 'Sin Datos';
  });

  const chartData = $derived(
    app.prs
      .filter((p) => p.movement === displayMovement)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  );

  const maxWeight = $derived(Math.max(...chartData.map((p) => p.weight), 1));

  async function handleAddPr() {
    if (!movement || !weight) return;
    const user = await getSessionUser();
    if (!user) return;
    isSubmitting = true;
    const { error } = await supabase.from('prs').insert({
      movement,
      weight: parseFloat(weight),
      unit,
      date: new Date().toISOString().split('T')[0],
      user_id: user.id,
    });
    isSubmitting = false;
    if (!error) {
      movement = '';
      weight = '';
    } else console.error(error);
  }
</script>

<div class="space-y-6">
  <header class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
    <div>
      <h1 class="text-3xl font-black text-white flex items-center gap-3">
        <BookOpen class="text-orange-500 w-8 h-8" /> Mi Diario
      </h1>
      <p class="text-slate-400 text-sm mt-1">Tu progreso personal.</p>
    </div>
    <div class="flex bg-slate-800 p-1 rounded-xl border border-slate-700">
      <button type="button" onclick={() => (activeTab = 'benchmarks')} class={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 ${activeTab === 'benchmarks' ? 'bg-orange-600 text-white' : 'text-slate-400'}`}>
        <TrendingUp size={16} /> Benchmarks
      </button>
      <button type="button" onclick={() => (activeTab = 'history')} class={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 ${activeTab === 'history' ? 'bg-orange-600 text-white' : 'text-slate-400'}`}>
        <History size={16} /> Historial
      </button>
    </div>
  </header>

  {#if activeTab === 'benchmarks'}
    <section class="bg-slate-800 p-6 rounded-3xl border border-slate-700 space-y-4">
      <h3 class="text-lg font-bold text-white flex items-center gap-2"><Plus class="text-orange-500" /> Nuevo Record</h3>
      <div class="flex flex-col md:flex-row gap-4">
        <input bind:value={movement} placeholder="Ej: Deadlift" class="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-orange-500" />
        <input type="number" bind:value={weight} placeholder="Peso" class="md:w-32 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-orange-500" />
        <select bind:value={unit} class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-3 text-white font-bold">
          <option value="kg">kg</option>
          <option value="lbs">lbs</option>
        </select>
        <button type="button" onclick={handleAddPr} disabled={isSubmitting || !movement || !weight} class="bg-orange-600 text-white px-8 py-3 rounded-xl font-bold disabled:opacity-50">
          Registrar
        </button>
      </div>
    </section>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div class="bg-slate-800 p-6 rounded-3xl border border-slate-700">
        <h3 class="font-bold text-slate-400 uppercase text-xs mb-4">Progreso: {displayMovement}</h3>
        <div class="h-48 flex items-end gap-2">
          {#if chartData.length === 0}
            <p class="text-slate-500 text-sm italic m-auto">Sin datos</p>
          {:else}
            {#each chartData as point}
              <div class="flex-1 flex flex-col items-center gap-1">
                <span class="text-[10px] text-slate-500">{point.weight}</span>
                <div class="w-full bg-orange-500/80 rounded-t-md" style={`height: ${(point.weight / maxWeight) * 100}%`}></div>
              </div>
            {/each}
          {/if}
        </div>
      </div>

      <div class="bg-slate-800 p-6 rounded-3xl border border-slate-700 space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="font-bold text-slate-400 uppercase text-xs">Mis Records</h3>
          <input bind:value={searchTerm} placeholder="Buscar..." class="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white outline-none" />
        </div>
        <div class="space-y-3 max-h-64 overflow-y-auto">
          {#each filteredPrs as pr}
            <div class="flex items-center justify-between p-4 bg-slate-900 rounded-2xl border border-slate-700">
              <div class="flex items-center gap-3">
                <div class="bg-orange-500/10 p-2 rounded-xl"><Dumbbell class="text-orange-500 w-5 h-5" /></div>
                <div>
                  <p class="font-bold text-white text-sm">{pr.movement}</p>
                  <p class="text-[10px] text-slate-500 uppercase">{pr.date}</p>
                </div>
              </div>
              <div class="text-right">
                <span class="text-xl font-black text-white">{pr.weight}</span>
                <span class="text-xs text-orange-500 ml-1 font-bold">{pr.unit}</span>
              </div>
            </div>
          {:else}
            <p class="text-center py-8 text-slate-500 text-sm italic">No hay records.</p>
          {/each}
        </div>
      </div>
    </div>
  {:else}
    <div class="bg-slate-800 p-6 rounded-3xl border border-slate-700 space-y-4">
      {#each myScores as score}
        <div class="bg-slate-900 rounded-2xl border border-slate-700 p-5">
          <div class="flex justify-between mb-2">
            <div>
              <span class={`text-[9px] font-bold px-2 py-0.5 rounded-full ${score.rx ? 'bg-orange-500/10 text-orange-500' : 'bg-slate-700 text-slate-400'}`}>{score.rx ? 'RX' : 'SCALED'}</span>
              <h4 class="text-lg font-black text-white mt-1">{score.score}</h4>
            </div>
            <div class="text-right">
              <p class="text-[10px] font-bold text-slate-500 uppercase">{score.date}</p>
              <Award size={18} class="text-orange-500 mt-1 ml-auto" />
            </div>
          </div>
          {#if score.notes}
            <p class="text-xs text-slate-400 italic">"{score.notes}"</p>
          {/if}
        </div>
      {:else}
        <p class="text-center py-12 text-slate-600">Aún no has logueado ningún WOD.</p>
      {/each}
    </div>
  {/if}
</div>
