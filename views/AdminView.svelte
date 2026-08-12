<script lang="ts">
  import {
    Settings,
    Users,
    TrendingUp,
    BarChart3,
    Calendar as CalendarIcon,
    ChevronLeft,
    ChevronRight,
    MessageCircle,
    Check,
    X,
  } from '@lucide/svelte';
  import { app } from '../lib/app.svelte';
  import { supabase } from '../lib/supabase';
  import type { WOD } from '../types';

  let activeTab = $state<'metrics' | 'wods'>('metrics');
  let currentMonth = $state(new Date());
  let selectedDate = $state<string | null>(null);
  let isWodModalOpen = $state(false);
  let isSubmitting = $state(false);
  let saveSuccess = $state(false);
  let editingWod = $state<Partial<WOD>>({
    title: '',
    type: 'AMRAP',
    description: '',
    scheduledTime: '05:00',
  });

  const weeklyTrends = [
    { day: 'Lun', count: 15 },
    { day: 'Mar', count: 14 },
    { day: 'Mié', count: 8 },
    { day: 'Jue', count: 15 },
    { day: 'Vie', count: 5 },
  ];

  const calendarDays = $derived.by(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days: Array<{ day: number; date: string; wod?: WOD } | null> = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({ day: d, date, wod: app.wods.find((w) => w.date === date) });
    }
    return days;
  });

  function changeMonth(offset: number) {
    currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + offset, 1);
  }

  function handleDayClick(date: string, existing?: WOD) {
    selectedDate = date;
    editingWod = existing
      ? { ...existing }
      : { title: '', type: 'AMRAP', description: '', scheduledTime: '05:00' };
    isWodModalOpen = true;
  }

  async function handleSaveWod() {
    if (!selectedDate) return;
    isSubmitting = true;
    const payload = {
      date: selectedDate,
      title: editingWod.title || 'WOD sin título',
      type: editingWod.type || 'AMRAP',
      description: editingWod.description || '',
      scheduled_time: editingWod.scheduledTime || '05:00',
    };
    const { error } = editingWod.id
      ? await supabase.from('wods').update(payload).eq('id', editingWod.id)
      : await supabase.from('wods').insert(payload);
    isSubmitting = false;
    if (error) {
      console.error(error);
      return;
    }
    saveSuccess = true;
    setTimeout(() => {
      saveSuccess = false;
      isWodModalOpen = false;
    }, 1200);
  }

  async function handleDeleteWod() {
    if (!editingWod.id || !confirm('¿Eliminar este WOD?')) return;
    isSubmitting = true;
    await supabase.from('wods').delete().eq('id', editingWod.id);
    isSubmitting = false;
    isWodModalOpen = false;
  }
</script>

<div class="space-y-6">
  <header class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
    <h1 class="text-3xl font-black text-white flex items-center gap-3">
      <Settings class="text-orange-500 w-8 h-8" /> Admin
    </h1>
    <div class="flex bg-slate-800 p-1 rounded-xl border border-slate-700">
      <button type="button" onclick={() => (activeTab = 'metrics')} class={`px-4 py-2 rounded-lg text-sm font-bold ${activeTab === 'metrics' ? 'bg-orange-600 text-white' : 'text-slate-400'}`}>Métricas</button>
      <button type="button" onclick={() => (activeTab = 'wods')} class={`px-4 py-2 rounded-lg text-sm font-bold ${activeTab === 'wods' ? 'bg-orange-600 text-white' : 'text-slate-400'}`}>Programador</button>
    </div>
  </header>

  {#if activeTab === 'metrics'}
    <section class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div class="bg-slate-800 p-6 rounded-3xl border border-slate-700">
        <div class="flex items-center gap-2 text-slate-500 mb-2"><Users size={16} /><span class="text-xs font-bold uppercase">Asistencias</span></div>
        <p class="text-4xl font-black text-white">{app.attendance.length}</p>
      </div>
      <div class="bg-slate-800 p-6 rounded-3xl border border-slate-700">
        <div class="flex items-center gap-2 text-slate-500 mb-2"><TrendingUp size={16} /><span class="text-xs font-bold uppercase">Resultados</span></div>
        <p class="text-4xl font-black text-white">{app.scores.length}</p>
      </div>
      <div class="bg-slate-800 p-6 rounded-3xl border border-slate-700">
        <div class="flex items-center gap-2 text-slate-500 mb-2"><BarChart3 size={16} /><span class="text-xs font-bold uppercase">WODs</span></div>
        <p class="text-4xl font-black text-white">{app.wods.length}</p>
      </div>
    </section>
    <section class="bg-slate-800 rounded-3xl border border-slate-700 p-6">
      <h3 class="font-black text-white mb-4 uppercase italic flex items-center gap-2"><TrendingUp class="text-orange-500" /> Tendencia Semanal</h3>
      <div class="grid grid-cols-5 gap-2 h-32 items-end">
        {#each weeklyTrends as t}
          <div class="bg-orange-500/30 rounded-t-lg relative" style={`height: ${(t.count / 15) * 100}%`}>
            <span class="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[10px] font-bold text-slate-500">{t.day}</span>
          </div>
        {/each}
      </div>
    </section>
  {:else}
    <section class="bg-slate-800 p-6 rounded-3xl border border-slate-700">
      <div class="flex items-center justify-between mb-6">
        <h3 class="text-lg font-bold text-white flex items-center gap-2"><CalendarIcon class="text-orange-500" /> Programador</h3>
        <div class="flex items-center gap-3">
          <span class="text-sm font-black text-slate-300 uppercase italic">
            {currentMonth.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })}
          </span>
          <button type="button" onclick={() => changeMonth(-1)} class="p-1.5 bg-slate-900 border border-slate-700 rounded-lg text-slate-400"><ChevronLeft size={16} /></button>
          <button type="button" onclick={() => changeMonth(1)} class="p-1.5 bg-slate-900 border border-slate-700 rounded-lg text-slate-400"><ChevronRight size={16} /></button>
        </div>
      </div>
      <div class="grid grid-cols-7 gap-2">
        {#each ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'] as d}
          <div class="text-center text-[10px] font-bold text-slate-500 uppercase py-2">{d}</div>
        {/each}
        {#each calendarDays as d, i}
          <button
            type="button"
            disabled={!d}
            onclick={() => d && handleDayClick(d.date, d.wod)}
            class={`aspect-square rounded-xl border flex items-center justify-center text-xs font-black ${
              !d
                ? 'border-transparent'
                : d.wod
                  ? 'bg-orange-500/10 border-orange-500/50 text-orange-500'
                  : 'bg-slate-900/50 border-slate-700 text-slate-500'
            }`}
          >
            {d?.day ?? ''}
          </button>
        {/each}
      </div>
    </section>
  {/if}
</div>

{#if isWodModalOpen}
  <div class="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4">
    <div class="bg-slate-800 w-full max-w-lg rounded-[2rem] border border-slate-700 p-8 space-y-4">
      <div class="flex justify-between items-center">
        <h3 class="text-xl font-black text-white uppercase italic">WOD · {selectedDate}</h3>
        <button type="button" onclick={() => (isWodModalOpen = false)} class="text-slate-400"><X /></button>
      </div>
      <input bind:value={editingWod.title} placeholder="Título" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none" />
      <select bind:value={editingWod.type} class="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white">
        <option value="AMRAP">AMRAP</option>
        <option value="For Time">For Time</option>
        <option value="EMOM">EMOM</option>
        <option value="Strength">Strength</option>
      </select>
      <input bind:value={editingWod.scheduledTime} placeholder="05:00" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none" />
      <textarea bind:value={editingWod.description} placeholder="Descripción del WOD" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white h-32 resize-none outline-none"></textarea>
      <div class="flex gap-3">
        {#if editingWod.id}
          <button type="button" onclick={handleDeleteWod} class="px-4 py-3 rounded-xl bg-red-600/20 text-red-400 font-bold">Eliminar</button>
        {/if}
        <button type="button" onclick={handleSaveWod} disabled={isSubmitting} class="flex-1 bg-orange-600 text-white py-3 rounded-xl font-black flex items-center justify-center gap-2">
          {#if saveSuccess}<Check /> Guardado{:else}Guardar{/if}
        </button>
      </div>
      <p class="text-[10px] text-slate-500 flex items-center gap-1"><MessageCircle size={12} /> Solo coaches pueden programar WODs</p>
    </div>
  </div>
{/if}
