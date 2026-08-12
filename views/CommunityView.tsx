
import React, { useState } from 'react';
import { CommunityPost, Goal } from '../types';
import ImageEditor from '../components/ImageEditor';
import { Users, Heart, MessageSquare, Share2, Target, Plus, CheckCircle2, Circle, Trash2, Award } from 'lucide-react';
import { supabase, getSessionUser } from '../lib/supabase';

interface CommunityViewProps {
  posts: CommunityPost[];
  goals: Goal[];
  username: string;
}

const CommunityView: React.FC<CommunityViewProps> = ({ posts, goals, username }) => {
  const [activeTab, setActiveTab] = useState<'wall' | 'goals'>('wall');
  const [isPosting, setIsPosting] = useState(false);
  const [isSubmittingPost, setIsSubmittingPost] = useState(false);
  const [newPostContent, setNewPostContent] = useState('');
  const [pendingImageUrl, setPendingImageUrl] = useState<string | null>(null);

  const [isAddingGoal, setIsAddingGoal] = useState(false);
  const [isSubmittingGoal, setIsSubmittingGoal] = useState(false);
  const [newGoalText, setNewGoalText] = useState('');
  const [newGoalCategory, setNewGoalCategory] = useState<Goal['category']>('Other');

  const handleCreatePost = async () => {
    if (!newPostContent && !pendingImageUrl) return;
    const user = await getSessionUser();
    if (!user) return;

    setIsSubmittingPost(true);
    const { error } = await supabase.from('posts').insert({
      user_name: username,
      user_id: user.id,
      content: newPostContent,
      image_url: pendingImageUrl || null,
      likes: 0,
    });

    if (error) {
      console.error('Error creating post:', error);
    } else {
      setNewPostContent('');
      setPendingImageUrl(null);
      setIsPosting(false);
    }
    setIsSubmittingPost(false);
  };

  const handleAddGoal = async () => {
    if (!newGoalText) return;
    const user = await getSessionUser();
    if (!user) return;

    setIsSubmittingGoal(true);
    const { error } = await supabase.from('goals').insert({
      user_id: user.id,
      text: newGoalText,
      completed: false,
      category: newGoalCategory,
      created_at: new Date().toISOString().split('T')[0],
    });

    if (error) {
      console.error('Error adding goal:', error);
    } else {
      setNewGoalText('');
      setIsAddingGoal(false);
    }
    setIsSubmittingGoal(false);
  };

  const toggleGoal = async (id: string, currentStatus: boolean) => {
    const { error } = await supabase
      .from('goals')
      .update({ completed: !currentStatus })
      .eq('id', id);
    if (error) console.error('Error toggling goal:', error);
  };

  const deleteGoal = async (id: string) => {
    if (!window.confirm('¿Eliminar esta meta?')) return;
    const { error } = await supabase.from('goals').delete().eq('id', id);
    if (error) console.error('Error deleting goal:', error);
  };

  const completedGoals = goals.filter(g => g.completed).length;

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-3xl font-black text-white flex items-center gap-3">
          <Users className="text-orange-500 w-8 h-8" />
          Comunidad
        </h1>
        
        <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700">
          <button 
            onClick={() => setActiveTab('wall')}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'wall' ? 'bg-orange-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Muro
          </button>
          <button 
            onClick={() => setActiveTab('goals')}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'goals' ? 'bg-orange-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Mis Metas
          </button>
        </div>
      </div>

      {activeTab === 'wall' ? (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="flex justify-end">
            <button 
              onClick={() => setIsPosting(!isPosting)}
              className="bg-slate-800 text-white border border-slate-700 px-5 py-2.5 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-700 transition-all active:scale-95"
            >
              {isPosting ? 'Cancelar' : 'Nueva Publicación'}
            </button>
          </div>

          {isPosting && (
            <div className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-300">
              <ImageEditor onImageEdited={(url) => setPendingImageUrl(url)} />
              <div className="bg-slate-800 p-8 rounded-[2rem] border border-slate-700 space-y-4 shadow-2xl">
                <textarea
                  placeholder={`¿Cómo estuvo el entrenamiento, ${username}?`}
                  value={newPostContent}
                  onChange={(e) => setNewPostContent(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 text-white outline-none focus:ring-2 focus:ring-orange-500 h-28 resize-none font-medium"
                />
                <button
                  onClick={handleCreatePost}
                  disabled={isSubmittingPost || (!newPostContent && !pendingImageUrl)}
                  className="w-full bg-white text-slate-950 hover:bg-orange-500 hover:text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest transition-all shadow-xl active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSubmittingPost ? (
                    <div className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    'Publicar en el Box'
                  )}
                </button>
              </div>
            </div>
          )}

          <div className="space-y-6">
            {posts.map(post => (
              <article key={post.id} className="bg-slate-800 rounded-[2.5rem] overflow-hidden border border-slate-700 shadow-xl group hover:border-slate-600 transition-all">
                <div className="p-8">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-orange-600 flex items-center justify-center font-black text-white text-lg shadow-lg rotate-3">
                      {post.userName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-black text-white text-base italic uppercase">{post.userName}</h4>
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                        {new Date(post.timestamp).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                  <p className="text-slate-300 mb-6 leading-relaxed text-lg font-medium">{post.content}</p>
                  {post.imageUrl && (
                    <div className="rounded-3xl overflow-hidden border border-slate-700 mb-6 bg-slate-950 shadow-inner">
                      <img src={post.imageUrl} alt="Post content" className="w-full h-auto max-h-[500px] object-contain mx-auto" />
                    </div>
                  )}
                  <div className="flex items-center gap-6 pt-6 border-t border-slate-700/50">
                    <button className="flex items-center gap-2 text-slate-400 hover:text-red-500 transition-colors font-bold group">
                      <Heart size={20} className="group-hover:fill-current" />
                      <span className="text-sm">{post.likes}</span>
                    </button>
                    <button className="flex items-center gap-2 text-slate-400 hover:text-blue-500 transition-colors font-bold">
                      <MessageSquare size={20} />
                      <span className="text-sm">Comentar</span>
                    </button>
                    <button className="flex items-center gap-2 text-slate-400 hover:text-green-500 transition-colors ml-auto">
                      <Share2 size={20} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="bg-slate-800 p-8 rounded-[2.5rem] border border-slate-700 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
              <Award size={180} className="text-orange-500" />
            </div>
            <div className="relative z-10">
              <h3 className="text-2xl font-black text-white mb-2 italic uppercase">Tus Metas, {username}</h3>
              <p className="text-slate-400 text-sm mb-8 font-medium">Visualiza y conquista tus próximos hitos en el box.</p>
              
              <div className="flex items-center gap-6">
                <div className="flex-1">
                  <div className="flex justify-between mb-3">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Progreso de la Manada</span>
                    <span className="text-[10px] font-black text-orange-500 uppercase tracking-widest">{completedGoals} / {goals.length} Logradas</span>
                  </div>
                  <div className="w-full bg-slate-950 h-3 rounded-full border border-slate-800 overflow-hidden shadow-inner">
                    <div 
                      className="bg-gradient-to-r from-orange-600 to-amber-500 h-full transition-all duration-1000"
                      style={{ width: `${goals.length > 0 ? (completedGoals / goals.length) * 100 : 0}%` }}
                    />
                  </div>
                </div>
                <button 
                  onClick={() => setIsAddingGoal(!isAddingGoal)}
                  className="bg-white text-slate-950 hover:bg-orange-500 hover:text-white p-4 rounded-2xl shadow-2xl active:scale-95 transition-all"
                >
                  <Plus size={28} />
                </button>
              </div>
            </div>
          </div>

          {isAddingGoal && (
            <div className="bg-slate-800 p-8 rounded-[2.5rem] border border-slate-700 shadow-3xl animate-in slide-in-from-top-4 duration-300">
              <h4 className="text-white font-black mb-6 flex items-center gap-3 uppercase italic">
                <Target size={22} className="text-orange-500" />
                Nueva Meta
              </h4>
              <div className="space-y-6">
                <input 
                  type="text"
                  placeholder="Ej: Lograr 10 Pull-ups estrictos"
                  value={newGoalText}
                  onChange={(e) => setNewGoalText(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 text-white outline-none focus:ring-2 focus:ring-orange-500 font-medium"
                />
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {(['Strength', 'Skill', 'Endurance', 'Other'] as const).map(cat => (
                    <button
                      key={cat}
                      onClick={() => setNewGoalCategory(cat)}
                      className={`py-3 px-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${
                        newGoalCategory === cat 
                        ? 'bg-orange-600 border-orange-400 text-white shadow-lg' 
                        : 'bg-slate-950 border-slate-800 text-slate-500'
                      }`}
                    >
                      {cat === 'Strength' ? 'Fuerza' : cat === 'Skill' ? 'Habilidad' : cat === 'Endurance' ? 'Endurance' : 'Otro'}
                    </button>
                  ))}
                </div>
                <div className="flex gap-4 pt-2">
                  <button 
                    onClick={() => setIsAddingGoal(false)}
                    className="flex-1 py-4 text-slate-500 font-black hover:text-white transition-all uppercase text-sm"
                  >
                    Cerrar
                  </button>
                  <button 
                    onClick={handleAddGoal}
                    disabled={isSubmittingGoal || !newGoalText}
                    className="flex-[2] bg-white text-slate-950 py-4 rounded-2xl font-black hover:bg-orange-500 hover:text-white transition-all shadow-xl text-sm uppercase tracking-widest disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isSubmittingGoal ? (
                      <div className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      'Añadir Meta'
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4">
            {goals.length > 0 ? (
              goals.sort((a,b) => (a.completed === b.completed ? 0 : a.completed ? 1 : -1)).map(goal => (
                <div 
                  key={goal.id} 
                  className={`bg-slate-800 p-6 rounded-[1.8rem] border transition-all flex items-center gap-5 group shadow-lg ${
                    goal.completed ? 'border-green-600/30 bg-green-900/5' : 'border-slate-700 hover:border-slate-600'
                  }`}
                >
                  <button 
                    onClick={() => toggleGoal(goal.id, goal.completed)}
                    className={`transition-all duration-300 ${goal.completed ? 'text-green-500 scale-110' : 'text-slate-700 hover:text-orange-500 hover:scale-110'}`}
                  >
                    {goal.completed ? <CheckCircle2 size={32} /> : <Circle size={32} />}
                  </button>
                  
                  <div className="flex-1">
                    <p className={`text-base font-black uppercase italic ${goal.completed ? 'text-slate-600 line-through' : 'text-white'}`}>
                      {goal.text}
                    </p>
                    <div className="flex items-center gap-3 mt-1.5">
                      <span className={`text-[9px] font-black uppercase px-2.5 py-1 rounded-lg border ${
                        goal.category === 'Strength' ? 'text-orange-500 border-orange-500/20 bg-orange-500/5' :
                        goal.category === 'Skill' ? 'text-blue-500 border-blue-500/20 bg-blue-500/5' :
                        goal.category === 'Endurance' ? 'text-green-500 border-green-500/20 bg-green-500/5' :
                        'text-slate-500 border-slate-500/20 bg-slate-500/5'
                      }`}>
                        {goal.category}
                      </span>
                      <span className="text-[9px] text-slate-600 font-bold uppercase tracking-tight">Desde {goal.createdAt}</span>
                    </div>
                  </div>

                  <button 
                    onClick={() => deleteGoal(goal.id)}
                    className="p-3 text-slate-700 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all active:scale-90"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))
            ) : (
              <div className="text-center py-20 bg-slate-800/50 rounded-[2.5rem] border-2 border-slate-800 border-dashed">
                <Target className="w-16 h-16 text-slate-800 mx-auto mb-4" />
                <p className="text-slate-500 font-black uppercase italic">No tienes metas activas, {username}.</p>
                <p className="text-slate-700 text-xs font-bold uppercase tracking-widest mt-2">¡Añade tu primer objetivo hoy!</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CommunityView;
