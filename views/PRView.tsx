
import React, { useState, useMemo, useEffect } from 'react';
import { PRRecord, ScoreEntry } from '../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { BookOpen, Plus, Target, Search, History, TrendingUp, Dumbbell, Award } from 'lucide-react';
import { supabase, getSessionUser } from '../lib/supabase';

interface PRViewProps {
  prs: PRRecord[];
  scores: ScoreEntry[];
  username: string;
}

const PRView: React.FC<PRViewProps> = ({ prs, scores, username }) => {
  const [activeTab, setActiveTab] = useState<'benchmarks' | 'history'>('benchmarks');
  const [newPr, setNewPr] = useState<{ movement: string; weight: string; unit: 'kg' | 'lbs' }>({ 
    movement: '', 
    weight: '', 
    unit: 'kg' 
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    void getSessionUser().then((u) => setCurrentUserId(u?.id ?? null));
  }, []);

  const myScores = useMemo(() => {
    if (!currentUserId) return [];
    return scores
      .filter((s) => s.userId === currentUserId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [scores, currentUserId]);

  const handleAddPr = async () => {
    if (!newPr.movement || !newPr.weight) return;
    const user = await getSessionUser();
    if (!user) return;

    setIsSubmitting(true);
    const { error } = await supabase.from('prs').insert({
      movement: newPr.movement,
      weight: parseFloat(newPr.weight),
      unit: newPr.unit,
      date: new Date().toISOString().split('T')[0],
      user_id: user.id,
    });

    if (error) {
      console.error('Error saving PR:', error);
    } else {
      setNewPr({ movement: '', weight: '', unit: newPr.unit });
    }
    setIsSubmitting(false);
  };

  const filteredPrs = useMemo(() => {
    return prs.filter(pr => 
      pr.movement.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [prs, searchTerm]);

  const displayMovement = useMemo(() => {
    const exactMatch = prs.find(p => p.movement.toLowerCase() === searchTerm.toLowerCase());
    if (exactMatch) return exactMatch.movement;
    if (filteredPrs.length > 0 && searchTerm !== '') return filteredPrs[0].movement;
    return prs.length > 0 ? prs[0].movement : 'Sin Datos';
  }, [searchTerm, prs, filteredPrs]);

  const chartData = prs
    .filter(p => p.movement === displayMovement)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map(p => ({ date: p.date, weight: p.weight }));

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
            <h1 className="text-3xl font-black text-white flex items-center gap-3">
                <BookOpen className="text-orange-500 w-8 h-8" />
                Mi Diario
            </h1>
            <p className="text-slate-400 text-sm mt-1">Tu progreso personal paso a paso.</p>
        </div>

        <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700">
          <button 
            onClick={() => setActiveTab('benchmarks')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'benchmarks' ? 'bg-orange-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-200'}`}
          >
            <TrendingUp size={16} />
            Benchmarks
          </button>
          <button 
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'history' ? 'bg-orange-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-200'}`}
          >
            <History size={16} />
            Historial WOD
          </button>
        </div>
      </header>

      {activeTab === 'benchmarks' ? (
        <div className="space-y-6 animate-in fade-in duration-300">
          <section className="bg-slate-800 p-6 rounded-3xl border border-slate-700 shadow-xl">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <Plus className="text-orange-500" />
              Nuevo Record de Fuerza/Habilidad
            </h3>
            <div className="flex flex-col md:flex-row gap-4">
              <input 
                type="text"
                placeholder="Ej: Deadlift, Pull-ups, Snatch..."
                value={newPr.movement}
                onChange={e => setNewPr({...newPr, movement: e.target.value})}
                className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-orange-500 transition-all"
              />
              <div className="flex gap-2">
                <input 
                  type="number"
                  placeholder="Peso"
                  value={newPr.weight}
                  onChange={e => setNewPr({...newPr, weight: e.target.value})}
                  className="flex-1 md:w-32 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-orange-500 transition-all"
                />
                <select 
                  value={newPr.unit}
                  onChange={e => setNewPr({...newPr, unit: e.target.value as 'kg' | 'lbs'})}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-3 text-white font-bold outline-none focus:ring-2 focus:ring-orange-500 cursor-pointer"
                >
                  <option value="kg">kg</option>
                  <option value="lbs">lbs</option>
                </select>
              </div>
              <button 
                onClick={handleAddPr}
                disabled={isSubmitting || !newPr.movement || !newPr.weight}
                className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg shadow-orange-600/20 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  'Registrar'
                )}
              </button>
            </div>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-800 p-6 rounded-3xl border border-slate-700 shadow-lg">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-400 uppercase text-xs">Progreso: {displayMovement}</h3>
                <TrendingUp size={16} className="text-orange-500" />
              </div>
              <div className="h-48 w-full">
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis dataKey="date" hide />
                      <YAxis stroke="#64748b" fontSize={10} axisLine={false} tickLine={false} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px' }}
                        labelStyle={{ color: '#94a3b8' }}
                      />
                      <Line type="monotone" dataKey="weight" stroke="#f97316" strokeWidth={3} dot={{ fill: '#f97316', strokeWidth: 2, r: 4 }} activeDot={{ r: 6, strokeWidth: 0 }} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                    <div className="h-full flex items-center justify-center text-slate-500 text-sm italic">
                        Selecciona un movimiento para ver progreso
                    </div>
                )}
              </div>
            </div>

            <div className="bg-slate-800 p-6 rounded-3xl border border-slate-700 space-y-4 shadow-lg overflow-hidden flex flex-col">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-400 uppercase text-xs">Mis Records</h3>
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-500" />
                    <input 
                        type="text"
                        placeholder="Buscar ejercicio..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="bg-slate-900 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white outline-none focus:ring-1 focus:ring-orange-500"
                    />
                </div>
              </div>
              
              <div className="space-y-3 flex-1 overflow-y-auto pr-2 custom-scrollbar max-h-64">
                {filteredPrs.length > 0 ? (
                  filteredPrs.map(pr => (
                    <div key={pr.id} className="flex items-center justify-between p-4 bg-slate-900 rounded-2xl border border-slate-700 hover:border-orange-500/50 transition-all group">
                      <div className="flex items-center gap-3">
                        <div className="bg-orange-500/10 p-2 rounded-xl group-hover:bg-orange-500/20 transition-colors">
                          <Dumbbell className="text-orange-500 w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-bold text-white text-sm">{pr.movement}</p>
                          <p className="text-[10px] text-slate-500 font-medium uppercase">{new Date(pr.date).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xl font-black text-white">{pr.weight}</span>
                        <span className="text-xs text-orange-500 ml-1 font-bold">{pr.unit}</span>
                      </div>
                    </div>
                  ))
                ) : (
                    <div className="text-center py-8 text-slate-500 text-sm italic">
                        No hay records guardados.
                    </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4 animate-in fade-in duration-300">
            <div className="bg-slate-800 p-6 rounded-3xl border border-slate-700 shadow-xl">
                <h3 className="text-white font-bold mb-4 flex items-center gap-2">
                    <History className="text-orange-500" />
                    Tus Entrenamientos Pasados
                </h3>
                <div className="space-y-4">
                    {myScores.length > 0 ? (
                        myScores.map(score => (
                            <div key={score.id} className="bg-slate-900 rounded-2xl border border-slate-700 p-5 group hover:border-orange-500/30 transition-all">
                                <div className="flex justify-between items-start mb-3">
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Resultado WOD</span>
                                            <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${score.rx ? 'bg-orange-500/10 text-orange-500' : 'bg-slate-700 text-slate-400'}`}>
                                                {score.rx ? 'RX' : 'SCALED'}
                                            </span>
                                        </div>
                                        <h4 className="text-lg font-black text-white">{score.score}</h4>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[10px] font-bold text-slate-500 uppercase">{score.date}</p>
                                        <Award size={18} className="text-orange-500 mt-1 ml-auto" />
                                    </div>
                                </div>
                                {score.notes && (
                                    <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
                                        <p className="text-xs text-slate-400 italic leading-relaxed">
                                            "{score.notes}"
                                        </p>
                                    </div>
                                )}
                            </div>
                        ))
                    ) : (
                        <div className="text-center py-12 text-slate-600">
                            <History size={48} className="mx-auto mb-4 opacity-20" />
                            <p>Aún no has logueado ningún WOD.</p>
                            <p className="text-xs mt-2 italic">Los resultados que publiques en el Scoreboard aparecerán aquí.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default PRView;
