<script lang="ts">
  import { Users, Heart, MessageSquare, Target, Plus, CheckCircle2, Circle, Trash2, Award } from '@lucide/svelte';
  import { app } from '../lib/app.svelte';
  import { supabase, getSessionUser } from '../lib/supabase';
  import ImageEditor from '../components/ImageEditor.svelte';
  import type { Goal } from '../types';

  let activeTab = $state<'wall' | 'goals'>('wall');
  let isPosting = $state(false);
  let newPostContent = $state('');
  let pendingImageUrl = $state<string | null>(null);
  let isSubmittingPost = $state(false);
  let isAddingGoal = $state(false);
  let newGoalText = $state('');
  let newGoalCategory = $state<Goal['category']>('Other');
  let isSubmittingGoal = $state(false);

  const username = $derived(app.user?.username || '');
  const completedGoals = $derived(app.goals.filter((g) => g.completed).length);

  async function handleCreatePost() {
    if (!newPostContent && !pendingImageUrl) return;
    const user = await getSessionUser();
    if (!user) return;
    isSubmittingPost = true;
    const { error } = await supabase.from('posts').insert({
      user_name: username,
      user_id: user.id,
      content: newPostContent,
      image_url: pendingImageUrl,
      likes: 0,
    });
    isSubmittingPost = false;
    if (!error) {
      newPostContent = '';
      pendingImageUrl = null;
      isPosting = false;
    }
  }

  async function handleAddGoal() {
    if (!newGoalText) return;
    const user = await getSessionUser();
    if (!user) return;
    isSubmittingGoal = true;
    const { error } = await supabase.from('goals').insert({
      user_id: user.id,
      text: newGoalText,
      completed: false,
      category: newGoalCategory,
      created_at: new Date().toISOString().split('T')[0],
    });
    isSubmittingGoal = false;
    if (!error) {
      newGoalText = '';
      isAddingGoal = false;
    }
  }

  async function toggleGoal(id: string, current: boolean) {
    await supabase.from('goals').update({ completed: !current }).eq('id', id);
  }

  async function deleteGoal(id: string) {
    if (!confirm('¿Eliminar esta meta?')) return;
    await supabase.from('goals').delete().eq('id', id);
  }
</script>

<div class="space-y-6 pb-12">
  <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
    <h1 class="text-3xl font-black text-white flex items-center gap-3">
      <Users class="text-orange-500 w-8 h-8" /> Comunidad
    </h1>
    <div class="flex bg-slate-800 p-1 rounded-xl border border-slate-700">
      <button type="button" onclick={() => (activeTab = 'wall')} class={`px-6 py-2 rounded-lg text-sm font-bold ${activeTab === 'wall' ? 'bg-orange-600 text-white' : 'text-slate-400'}`}>Muro</button>
      <button type="button" onclick={() => (activeTab = 'goals')} class={`px-6 py-2 rounded-lg text-sm font-bold ${activeTab === 'goals' ? 'bg-orange-600 text-white' : 'text-slate-400'}`}>Mis Metas</button>
    </div>
  </div>

  {#if activeTab === 'wall'}
    <div class="flex justify-end">
      <button type="button" onclick={() => (isPosting = !isPosting)} class="bg-slate-800 text-white border border-slate-700 px-5 py-2.5 rounded-2xl font-black text-xs uppercase">
        {isPosting ? 'Cancelar' : 'Nueva Publicación'}
      </button>
    </div>
    {#if isPosting}
      <div class="space-y-4">
        <ImageEditor onImageEdited={(url) => (pendingImageUrl = url)} />
        <div class="bg-slate-800 p-8 rounded-[2rem] border border-slate-700 space-y-4">
          <textarea bind:value={newPostContent} placeholder={`¿Cómo estuvo el entrenamiento, ${username}?`} class="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 text-white h-28 resize-none outline-none focus:ring-2 focus:ring-orange-500"></textarea>
          <button type="button" onclick={handleCreatePost} disabled={isSubmittingPost || (!newPostContent && !pendingImageUrl)} class="w-full bg-white text-slate-950 py-4 rounded-2xl font-black text-sm uppercase disabled:opacity-50">
            Publicar
          </button>
        </div>
      </div>
    {/if}
    <div class="space-y-6">
      {#each app.posts as post}
        <article class="bg-slate-800 rounded-[2.5rem] border border-slate-700 p-8">
          <div class="flex items-center gap-4 mb-6">
            <div class="w-12 h-12 rounded-2xl bg-orange-600 flex items-center justify-center font-black text-white">{post.userName.charAt(0).toUpperCase()}</div>
            <div>
              <h4 class="font-black text-white italic uppercase">{post.userName}</h4>
              <p class="text-[10px] text-slate-500 font-bold uppercase">{new Date(post.timestamp).toLocaleString('es-MX')}</p>
            </div>
          </div>
          <p class="text-slate-300 mb-6 text-lg">{post.content}</p>
          {#if post.imageUrl}
            <img src={post.imageUrl} alt="Post" class="rounded-3xl border border-slate-700 mb-6 max-h-[500px] object-contain w-full" />
          {/if}
          <div class="flex items-center gap-6 pt-6 border-t border-slate-700/50 text-slate-400">
            <span class="flex items-center gap-2 font-bold"><Heart size={20} /> {post.likes}</span>
            <span class="flex items-center gap-2 font-bold"><MessageSquare size={20} /> Comentar</span>
          </div>
        </article>
      {/each}
    </div>
  {:else}
    <div class="bg-slate-800 p-8 rounded-[2.5rem] border border-slate-700 relative overflow-hidden">
      <Award size={120} class="absolute top-4 right-4 opacity-5 text-orange-500" />
      <h3 class="text-2xl font-black text-white italic uppercase mb-2">Tus Metas, {username}</h3>
      <div class="flex items-center gap-6 mt-6">
        <div class="flex-1">
          <div class="flex justify-between mb-3">
            <span class="text-[10px] font-black text-slate-500 uppercase">Progreso</span>
            <span class="text-[10px] font-black text-orange-500 uppercase">{completedGoals} / {app.goals.length}</span>
          </div>
          <div class="w-full bg-slate-950 h-3 rounded-full overflow-hidden">
            <div class="bg-gradient-to-r from-orange-600 to-amber-500 h-full" style={`width: ${app.goals.length ? (completedGoals / app.goals.length) * 100 : 0}%`}></div>
          </div>
        </div>
        <button type="button" onclick={() => (isAddingGoal = !isAddingGoal)} class="bg-white text-slate-950 p-4 rounded-2xl"><Plus size={28} /></button>
      </div>
    </div>

    {#if isAddingGoal}
      <div class="bg-slate-800 p-8 rounded-[2.5rem] border border-slate-700 space-y-4">
        <input bind:value={newGoalText} placeholder="Ej: 10 Pull-ups estrictos" class="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 text-white outline-none focus:ring-2 focus:ring-orange-500" />
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
          {#each (['Strength', 'Skill', 'Endurance', 'Other'] as const) as cat}
            <button type="button" onclick={() => (newGoalCategory = cat)} class={`py-3 rounded-xl text-[10px] font-black uppercase border ${newGoalCategory === cat ? 'bg-orange-600 border-orange-400 text-white' : 'bg-slate-950 border-slate-800 text-slate-500'}`}>
              {cat}
            </button>
          {/each}
        </div>
        <button type="button" onclick={handleAddGoal} disabled={isSubmittingGoal || !newGoalText} class="w-full bg-white text-slate-950 py-4 rounded-2xl font-black uppercase disabled:opacity-50">Añadir Meta</button>
      </div>
    {/if}

    <div class="space-y-4">
      {#each app.goals as goal}
        <div class={`bg-slate-800 p-6 rounded-[1.8rem] border flex items-center gap-5 ${goal.completed ? 'border-green-600/30' : 'border-slate-700'}`}>
          <button type="button" onclick={() => toggleGoal(goal.id, goal.completed)} class={goal.completed ? 'text-green-500' : 'text-slate-700 hover:text-orange-500'}>
            {#if goal.completed}<CheckCircle2 size={32} />{:else}<Circle size={32} />{/if}
          </button>
          <div class="flex-1">
            <p class={`text-base font-black uppercase italic ${goal.completed ? 'text-slate-600 line-through' : 'text-white'}`}>{goal.text}</p>
            <span class="text-[9px] font-black uppercase text-orange-500">{goal.category}</span>
          </div>
          <button type="button" onclick={() => deleteGoal(goal.id)} class="text-slate-700 hover:text-red-500"><Trash2 size={18} /></button>
        </div>
      {:else}
        <div class="text-center py-20 border-2 border-dashed border-slate-800 rounded-[2.5rem]">
          <Target class="w-16 h-16 text-slate-800 mx-auto mb-4" />
          <p class="text-slate-500 font-black uppercase italic">No tienes metas activas</p>
        </div>
      {/each}
    </div>
  {/if}
</div>
