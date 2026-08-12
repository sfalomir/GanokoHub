
import React, { useState } from 'react';
import { WOD, ScoreEntry } from '../types';
import { Trophy, Timer, Plus, Check, X } from 'lucide-react';
import { supabase, getSessionUser } from '../lib/supabase';

interface ScoreboardViewProps {
  wod?: WOD;
  scores: ScoreEntry[];
  username: string;
}

const ScoreboardView: React.FC<ScoreboardViewProps> = ({ wod, scores, username }) => {
  const [showModal, setShowModal] = useState(false);
  const [newScore, setNewScore] = useState({ score: '', notes: '', rx: true });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const user = await getSessionUser();
    if (!user || !wod) return;

    setIsSubmitting(true);
    const { error } = await supabase.from('scores').insert({
      wod_id: wod.id,
      user_id: user.id,
      user_name: username,
      score: newScore.score,
      notes: newScore.notes,
      rx: newScore.rx,
      date: new Date().toISOString().split('T')[0],
    });

    if (error) {
      console.error('Error saving score:', error);
      setIsSubmitting(false);
      return;
    }

    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      setShowModal(false);
      setNewScore({ score: '', notes: '', rx: true });
    }, 1500);
    setIsSubmitting(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-black text-white flex items-center gap-3">
          <Trophy className="text-orange-500 w-8 h-8" />
          Scoreboard
        </h1>
        <button 
          onClick={() => setShowModal(true)}
          className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-orange-600/20 active:scale-95 transition-all"
        >
          <Plus size={20} />
          Log Score
        </button>
      </div>

      <div className="bg-slate-800 rounded-3xl border border-slate-700 p-6">
        {wod ? (
          <div className="flex items-center gap-4 mb-6 pb-6 border-b border-slate-700">
            <Timer className="text-orange-500" />
            <div>
              <h2 className="text-xl font-black text-white leading-none uppercase italic">{wod.title}</h2>
              <span className="text-xs text-slate-500 font-bold tracking-widest uppercase">{wod.type} • {wod.date}</span>
            </div>
          </div>
        ) : (
            <div className="text-center py-4 text-slate-500 font-bold italic">No hay WOD activo para hoy.</div>
        )}

        <div className="space-y-3">
          {scores.filter(s => s.wodId === wod?.id).length === 0 ? (
            <div className="text-center py-8 text-slate-500 italic">Aún no hay resultados registrados para este WOD.</div>
          ) : (
            scores.filter(s => s.wodId === wod?.id).map((s) => (
              <div key={s.id} className="flex items-center justify-between p-4 bg-slate-900 rounded-2xl border border-slate-800/50 hover:border-orange-500/30 transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-600/10 flex items-center justify-center font-black text-orange-500">
                    {s.userName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-bold text-white text-sm">{s.userName}</p>
                    <p className="text-xs text-slate-500 italic">"{s.notes}"</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xl font-black text-white leading-none tracking-tighter">{s.score}</p>
                  <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest ${s.rx ? 'bg-orange-600 text-white' : 'bg-slate-700 text-slate-400'}`}>
                    {s.rx ? 'RX' : 'Scaled'}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-800 w-full max-w-md rounded-[2.5rem] border border-slate-700 overflow-hidden shadow-3xl animate-in zoom-in duration-300">
            <div className="p-8 bg-orange-600">
              <h3 className="text-2xl font-black text-white uppercase italic">Log Workout</h3>
              <p className="text-white/80 text-xs font-bold uppercase tracking-widest">Registra tu marca, {username}</p>
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 ml-1">Resultado (Rnd+Reps o Tiempo)</label>
                <input 
                  required
                  type="text" 
                  value={newScore.score}
                  onChange={e => setNewScore({...newScore, score: e.target.value})}
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-orange-500 outline-none font-bold text-lg"
                  placeholder="Ej: 15+5"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 ml-1">Notas del WOD</label>
                <textarea 
                  value={newScore.notes}
                  onChange={e => setNewScore({...newScore, notes: e.target.value})}
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-orange-500 outline-none h-28 resize-none text-sm"
                  placeholder="¿Cómo te sentiste? Ej: Rompí en sets de 5..."
                />
              </div>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setNewScore({...newScore, rx: true})}
                  className={`flex-1 py-4 rounded-2xl font-black flex items-center justify-center gap-2 border transition-all ${
                    newScore.rx ? 'bg-orange-600 border-orange-500 text-white shadow-xl shadow-orange-600/20' : 'bg-slate-950 border-slate-800 text-slate-600'
                  }`}
                >
                  {newScore.rx && <Check size={16} />} RX
                </button>
                <button
                  type="button"
                  onClick={() => setNewScore({...newScore, rx: false})}
                  className={`flex-1 py-4 rounded-2xl font-black flex items-center justify-center gap-2 border transition-all ${
                    !newScore.rx ? 'bg-orange-600 border-orange-500 text-white shadow-xl shadow-orange-600/20' : 'bg-slate-950 border-slate-800 text-slate-600'
                  }`}
                >
                  {!newScore.rx && <Check size={16} />} SCALED
                </button>
              </div>
              <div className="flex gap-3 pt-2">
                {saveSuccess ? (
                  <div className="flex-1 bg-green-600 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2 animate-in zoom-in">
                    <Check size={20} /> ¡Score Guardado!
                  </div>
                ) : (
                  <>
                    <button 
                      type="button"
                      onClick={() => setShowModal(false)}
                      className="flex-1 py-4 rounded-2xl font-black text-slate-500 hover:text-white transition-colors uppercase text-sm"
                    >
                      Cancelar
                    </button>
                    <button 
                      type="submit"
                      disabled={isSubmitting || !newScore.score}
                      className="flex-[2] bg-white text-slate-950 hover:bg-orange-500 hover:text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest transition-all shadow-xl active:scale-95 disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <div className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin mx-auto" />
                      ) : (
                        'Guardar Resultado'
                      )}
                    </button>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScoreboardView;
