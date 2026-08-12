<script lang="ts">
  import { Sparkles, Loader2, Wand2, Upload } from '@lucide/svelte';
  import { editImageWithGemini } from '../services/geminiService';

  let {
    onImageEdited,
  }: {
    onImageEdited: (url: string) => void;
  } = $props();

  let image = $state<string | null>(null);
  let prompt = $state('');
  let isEditing = $state(false);

  function handleFileChange(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      image = reader.result as string;
    };
    reader.readAsDataURL(file);
  }

  async function handleEdit() {
    if (!image || !prompt) return;
    isEditing = true;
    const result = await editImageWithGemini(image, prompt);
    isEditing = false;
    if (result) {
      image = result;
      onImageEdited(result);
    }
  }
</script>

<div class="bg-slate-800 p-6 rounded-2xl border border-slate-700 space-y-4">
  <h3 class="text-xl font-bold flex items-center gap-2">
    <Sparkles class="text-orange-500" /> Editor de Fotos AI
  </h3>

  {#if !image}
    <label class="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-slate-600 rounded-xl cursor-pointer hover:bg-slate-700/50">
      <Upload class="w-10 h-10 text-slate-500 mb-2" />
      <span class="text-slate-400">Subir foto para editar</span>
      <input type="file" class="hidden" accept="image/*" onchange={handleFileChange} />
    </label>
  {:else}
    <div class="relative rounded-xl overflow-hidden aspect-video bg-black flex items-center justify-center">
      <img src={image} alt="To edit" class="max-h-full object-contain" />
      <button type="button" onclick={() => (image = null)} class="absolute top-2 right-2 bg-red-500/80 px-2 rounded-full text-white">×</button>
    </div>
    <div class="flex gap-2">
      <input
        bind:value={prompt}
        placeholder="Ej: Añade un filtro retro..."
        class="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-orange-500"
      />
      <button
        type="button"
        onclick={handleEdit}
        disabled={isEditing || !prompt}
        class="bg-orange-600 disabled:bg-slate-600 text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2"
      >
        {#if isEditing}<Loader2 class="animate-spin" />{:else}<Wand2 />{/if}
        {isEditing ? 'Editando...' : 'Aplicar AI'}
      </button>
    </div>
  {/if}
</div>
