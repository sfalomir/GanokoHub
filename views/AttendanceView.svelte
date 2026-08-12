<script lang="ts">
  import { ClipboardList, CalendarCheck } from '@lucide/svelte';
  import { app } from '../lib/app.svelte';

  const mine = $derived(app.attendance.filter((a) => a.userId === app.user?.uid));
</script>

<div class="space-y-6">
  <h1 class="text-3xl font-black text-white flex items-center gap-3">
    <ClipboardList class="text-orange-500 w-8 h-8" /> Mi Asistencia
  </h1>

  <div class="bg-slate-800 rounded-3xl border border-slate-700 overflow-hidden">
    <div class="p-6 border-b border-slate-700">
      <p class="text-slate-400 text-sm">
        Has asistido a <span class="text-white font-bold">{mine.length}</span> clases.
      </p>
    </div>
    <div class="divide-y divide-slate-700">
      {#each mine as record}
        <div class="p-6 flex items-center justify-between">
          <div class="flex items-center gap-4">
            <div class="bg-green-500/10 p-3 rounded-2xl"><CalendarCheck class="text-green-500" /></div>
            <div>
              <p class="font-bold text-white">{record.className}</p>
              <p class="text-xs text-slate-500">{record.date}</p>
            </div>
          </div>
          <span class="text-xs font-bold uppercase text-slate-500 bg-slate-900 px-3 py-1 rounded-full border border-slate-700">Completado</span>
        </div>
      {:else}
        <div class="p-12 text-center text-slate-500">No hay registros todavía.</div>
      {/each}
    </div>
  </div>
</div>
