<script lang="ts">
  import {
    Dumbbell,
    Calendar,
    Info,
    CheckCircle2,
    Lock,
    Clock,
    Activity,
    Zap,
    Trophy,
    Target,
  } from '@lucide/svelte';
  import { app } from '../lib/app.svelte';
  import { supabase, getSessionUser } from '../lib/supabase';
  import { generateWorkoutSummary } from '../services/geminiService';

  let summary = $state('');
  let checkedIn = $state(false);
  let selectedTime = $state<string | null>(null);

  const classTimes = {
    morning: ['5:30 AM', '6:00 AM', '7:00 AM', '8:00 AM', '9:00 AM'],
    afternoon: ['4:30 PM', '5:30 PM', '6:30 PM', '7:30 PM'],
  };

  const wod = $derived(app.currentWod);
  const username = $derived(app.user?.username || '');
  const mainGoal = $derived(app.user?.mainGoal || '');

  $effect(() => {
    if (!wod) {
      summary = '';
      return;
    }
    summary = 'Analizando estímulo del WOD...';
    void generateWorkoutSummary(wod.description).then((s) => {
      summary = s;
    });
  });

  $effect(() => {
    void getSessionUser().then((user) => {
      const today = new Date().toISOString().split('T')[0];
      const already = app.attendance.find((a) => a.date === today && a.userId === user?.id);
      if (already) {
        checkedIn = true;
        selectedTime = already.className.replace('CrossFit ', '');
      }
    });
  });

  async function handleCheckIn() {
    if (checkedIn || !selectedTime) return;
    const user = await getSessionUser();
    if (!user) return;
    const { error } = await supabase.from('attendance').insert({
      user_id: user.id,
      user_name: username,
      date: new Date().toISOString().split('T')[0],
      class_name: `CrossFit ${selectedTime}`,
    });
    if (!error) checkedIn = true;
    else console.error(error);
  }
</script>

<div class="space-y-8">
  <header class="flex flex-col md:flex-row md:items-center justify-between gap-4">
    <div class="space-y-1">
      <h1 class="text-4xl font-extrabold tracking-tight text-white">
        ¡Quibo, <span class="text-orange-500">{username}</span>!
      </h1>
      <p class="text-slate-400 font-medium italic">"No te ablandes hoy."</p>
    </div>
    <div class="inline-flex items-center gap-2 px-4 py-2 bg-slate-800/50 rounded-2xl border border-slate-700/50">
      <Calendar class="w-5 h-5 text-orange-500" />
      <span class="text-sm font-bold text-slate-200 uppercase">
        {new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}
      </span>
    </div>
  </header>

  <section class="bg-gradient-to-br from-indigo-900/40 to-slate-900 border border-indigo-500/20 p-6 rounded-[2rem]">
    <div class="flex items-start gap-4">
      <div class="bg-indigo-500/20 p-3 rounded-2xl text-indigo-400"><Target size={24} /></div>
      <div>
        <h3 class="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em]">Tu Objetivo</h3>
        <p class="text-white font-bold text-lg italic">"{mainGoal}"</p>
      </div>
    </div>
  </section>

  {#if !wod}
    <section class="bg-slate-800/40 rounded-[2rem] p-16 text-center border-2 border-slate-700/50 border-dashed">
      <Lock class="text-slate-600 w-10 h-10 mx-auto mb-6" />
      <h2 class="text-2xl font-black text-white mb-2 uppercase italic">Pizarra Reservada</h2>
      <p class="text-slate-400 max-w-sm mx-auto">El WOD se revela según el horario programado.</p>
    </section>
  {:else}
    <section class="bg-slate-800 rounded-[2rem] overflow-hidden border border-slate-700 shadow-2xl">
      <div class="bg-gradient-to-r from-orange-600 to-amber-600 p-8 relative">
        <span class="text-xs font-black text-white/90 uppercase tracking-[0.2em] flex items-center gap-2">
          <Activity class="w-4 h-4" /> Workout of the Day
        </span>
        <h2 class="text-4xl font-black text-white mt-2">{wod.title}</h2>
        <Dumbbell class="text-white/20 w-24 h-24 absolute -right-4 -bottom-4 rotate-12" />
      </div>
      <div class="p-8 space-y-8">
        <div class="grid grid-cols-2 gap-4">
          <div class="bg-slate-900/60 p-5 rounded-2xl border border-slate-700/50">
            <span class="text-[10px] text-slate-500 font-bold uppercase">Categoría</span>
            <p class="text-xl font-black text-white flex items-center gap-2 mt-1"><Zap class="w-4 h-4 text-amber-500" />{wod.type}</p>
          </div>
          <div class="bg-slate-900/60 p-5 rounded-2xl border border-slate-700/50">
            <span class="text-[10px] text-slate-500 font-bold uppercase">Publicado</span>
            <p class="text-xl font-black text-white flex items-center gap-2 mt-1"><Clock class="w-4 h-4 text-orange-500" />{wod.scheduledTime}</p>
          </div>
        </div>
        <div>
          <h3 class="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-3">
            <Info class="w-4 h-4 text-orange-500" /> Whiteboard
          </h3>
          <pre class="whiteboard-text bg-slate-900 border-2 border-slate-700 rounded-2xl p-6 text-slate-100 whitespace-pre-wrap">{wod.description}</pre>
        </div>
        {#if summary}
          <div class="bg-indigo-600/10 border border-indigo-500/20 p-5 rounded-2xl flex gap-4">
            <Zap class="w-5 h-5 text-indigo-400 flex-shrink-0" />
            <div>
              <h4 class="text-indigo-400 text-xs font-black uppercase">IA Coach</h4>
              <p class="text-slate-300 text-sm italic">{summary}</p>
            </div>
          </div>
        {/if}

        <div class="space-y-4 pt-4 border-t border-slate-700/50">
          <h3 class="text-xs font-black text-slate-400 uppercase">Registra tu Sesión</h3>
          <div class="space-y-2">
            <p class="text-[10px] font-bold text-slate-500 uppercase">Mañana</p>
            <div class="grid grid-cols-3 md:grid-cols-5 gap-2">
              {#each classTimes.morning as time}
                <button
                  type="button"
                  disabled={checkedIn}
                  onclick={() => (selectedTime = time)}
                  class={`py-2 px-1 rounded-xl text-xs font-bold border ${selectedTime === time ? 'bg-orange-600 border-orange-400 text-white' : 'bg-slate-900 border-slate-700 text-slate-400'}`}
                >{time}</button>
              {/each}
            </div>
          </div>
          <div class="space-y-2">
            <p class="text-[10px] font-bold text-slate-500 uppercase">Tarde</p>
            <div class="grid grid-cols-3 md:grid-cols-4 gap-2">
              {#each classTimes.afternoon as time}
                <button
                  type="button"
                  disabled={checkedIn}
                  onclick={() => (selectedTime = time)}
                  class={`py-2 px-1 rounded-xl text-xs font-bold border ${selectedTime === time ? 'bg-orange-600 border-orange-400 text-white' : 'bg-slate-900 border-slate-700 text-slate-400'}`}
                >{time}</button>
              {/each}
            </div>
          </div>
          <button
            type="button"
            onclick={handleCheckIn}
            disabled={!selectedTime && !checkedIn}
            class={`w-full py-5 rounded-[1.25rem] font-black text-lg uppercase tracking-widest flex items-center justify-center gap-3 ${
              checkedIn
                ? 'bg-green-600/10 text-green-500 border border-green-600/30'
                : !selectedTime
                  ? 'bg-slate-700 text-slate-500'
                  : 'bg-white text-slate-900 hover:bg-orange-50'
            }`}
          >
            {#if checkedIn}<CheckCircle2 class="w-6 h-6" />{/if}
            {checkedIn ? `Confirmado: ${selectedTime}` : 'Confirmar Check-In'}
          </button>
        </div>
      </div>
    </section>
  {/if}

  <section class="grid grid-cols-3 gap-4">
    <div class="bg-slate-800/60 p-5 rounded-[1.5rem] border border-slate-700/50 text-center">
      <span class="text-[10px] text-slate-500 font-black uppercase">Clases</span>
      <p class="text-3xl font-black text-white">{app.attendance.filter((a) => a.userName === username).length}</p>
    </div>
    <div class="bg-slate-800/60 p-5 rounded-[1.5rem] border border-slate-700/50 text-center">
      <span class="text-[10px] text-slate-500 font-black uppercase">Scores</span>
      <p class="text-3xl font-black text-white">{app.scores.length}</p>
    </div>
    <div class="bg-slate-800/60 p-5 rounded-[1.5rem] border border-slate-700/50 text-center">
      <span class="text-[10px] text-slate-500 font-black uppercase">PRs</span>
      <p class="text-3xl font-black text-white flex justify-center items-center gap-1"><Trophy class="w-5 h-5 text-amber-500" />{app.prs.length}</p>
    </div>
  </section>
</div>
