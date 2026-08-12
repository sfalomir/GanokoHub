
import React, { useState, useMemo } from 'react';
import { ScoreEntry, AttendanceRecord, WOD } from '../types';
import { 
  Settings, Download, Users, TrendingUp, BarChart, 
  Calendar as CalendarIcon, Plus, Trash2, Clock, Check, 
  ChevronLeft, ChevronRight, MessageCircle, Zap, UserX,
  AlertTriangle, Lightbulb, Code, Send, ShieldAlert, X
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface RawAthleteData {
  nombre: string;
  objetivo: string;
  dias_ausente: number;
  ultima_nota?: string;
  horario_habitual?: string;
}

interface AdminViewProps {
  scores: ScoreEntry[];
  attendance: AttendanceRecord[];
  wods: WOD[];
}

const AdminView: React.FC<AdminViewProps> = ({ scores, attendance, wods }) => {
  const [activeTab, setActiveTab] = useState<'metrics' | 'wods' | 'assistant'>('metrics');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [rawJson, setRawJson] = useState('');
  const [processedAthletes, setProcessedAthletes] = useState<RawAthleteData[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // States for WOD Modal
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [isWodModalOpen, setIsWodModalOpen] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [editingWod, setEditingWod] = useState<Partial<WOD>>({
    title: '',
    type: 'AMRAP',
    description: '',
    scheduledTime: '05:00'
  });

  const weeklyTrends = [
    { day: 'Lun', count: 15, status: 'full' },
    { day: 'Mar', count: 14, status: 'stable' },
    { day: 'Mié', count: 8, status: 'drop', reason: 'Fútbol' },
    { day: 'Jue', count: 15, status: 'stable' },
    { day: 'Vie', count: 5, status: 'critical', reason: 'After/Fiesta' },
  ];

  const getPriority = (dias: number, nota?: string) => {
    if (dias >= 7) return { label: 'CRÍTICA', color: 'text-red-500 bg-red-500/10' };
    if (dias >= 4 || (nota && nota.toLowerCase().includes('nueva'))) return { label: 'ALTA', color: 'text-orange-500 bg-orange-500/10' };
    return { label: 'MEDIA', color: 'text-amber-500 bg-amber-500/10' };
  };

  const generateCoachMessage = (athlete: RawAthleteData) => {
    const { nombre, dias_ausente, objetivo, ultima_nota, horario_habitual } = athlete;
    if (dias_ausente <= 3) {
      const extra = ultima_nota?.toLowerCase().includes('nueva') ? ' No le aflojes ahora que vas empezando.' : '';
      return `¡Qué onda ${nombre}! Te perdimos en el rack de las ${horario_habitual || 'siempre'}, ¿le damos hoy para seguir con lo de ${objetivo.toLowerCase()}?${extra} 💪🔥`;
    } else if (dias_ausente <= 6) {
      return `¡Quibo ${nombre}! Se notó tu ausencia de ${dias_ausente} días, acuérdate que cuesta el doble retomar si te ablandas mucho tiempo jeje. ${ultima_nota ? `¿Cómo va eso de: ${ultima_nota.toLowerCase()}?` : ''} ¡Te veo hoy! 🏋️‍♂️🥤`;
    } else {
      return `¡Que rollo ${nombre}! Oye, ya pasaron ${dias_ausente} días... ¿qué hacemos para que regreses a los fierros? jejeje ya no te me desaparezcas. Saludos! 💪🔥`;
    }
  };

  const handleProcessJson = () => {
    try {
      const parsed = JSON.parse(rawJson);
      if (Array.isArray(parsed)) {
        setProcessedAthletes(parsed);
      } else {
        alert("El formato debe ser un Array de atletas.");
      }
    } catch (e) {
      alert("Error en el formato JSON. Revisa las comas y corchetes, coach.");
    }
  };

  const handleWhatsApp = (athlete: RawAthleteData) => {
    const msg = generateCoachMessage(athlete);
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days = [];
    for (let i = 0; i < firstDayOfMonth; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      const dayWod = wods.find(w => w.date === dateStr);
      days.push({ day: i, date: dateStr, wod: dayWod });
    }
    return days;
  }, [currentMonth, wods]);

  const changeMonth = (offset: number) => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + offset, 1));

  const handleDayClick = (date: string, existingWod?: WOD) => {
    setSelectedDate(date);
    if (existingWod) {
      setEditingWod(existingWod);
    } else {
      setEditingWod({
        title: '',
        type: 'AMRAP',
        description: '',
        scheduledTime: '05:00'
      });
    }
    setIsWodModalOpen(true);
  };

  const handleSaveWod = async () => {
    if (!selectedDate) return;

    setIsSubmitting(true);
    const payload = {
      date: selectedDate,
      title: editingWod.title || 'WOD sin título',
      type: (editingWod.type as WOD['type']) || 'AMRAP',
      description: editingWod.description || '',
      scheduled_time: editingWod.scheduledTime || '05:00',
    };

    const { error } = editingWod.id
      ? await supabase.from('wods').update(payload).eq('id', editingWod.id)
      : await supabase.from('wods').insert(payload);

    if (error) {
      console.error('Error saving WOD:', error);
      setIsSubmitting(false);
      return;
    }

    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      setIsWodModalOpen(false);
    }, 1500);
    setIsSubmitting(false);
  };

  const handleDeleteWod = async () => {
    if (!editingWod.id) return;
    if (!window.confirm('¿Estás seguro de eliminar este WOD?')) return;
    setIsSubmitting(true);
    const { error } = await supabase.from('wods').delete().eq('id', editingWod.id);
    if (error) console.error('Error deleting WOD:', error);
    else setIsWodModalOpen(false);
    setIsSubmitting(false);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h1 className="text-3xl font-black text-white flex items-center gap-3">
          <Settings className="text-orange-500 w-8 h-8" />
          Admin Dashboard
        </h1>
        <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700 overflow-x-auto max-w-full">
            <button onClick={() => setActiveTab('metrics')} className={`px-4 py-2 rounded-lg text-xs md:text-sm font-bold transition-all ${activeTab === 'metrics' ? 'bg-orange-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-200'}`}>Métricas</button>
            <button onClick={() => setActiveTab('wods')} className={`px-4 py-2 rounded-lg text-xs md:text-sm font-bold transition-all ${activeTab === 'wods' ? 'bg-orange-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-200'}`}>Programador</button>
            <button onClick={() => setActiveTab('assistant')} className={`px-4 py-2 rounded-lg text-xs md:text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'assistant' ? 'bg-orange-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-200'}`}><MessageCircle size={16} /> Asistente Coach</button>
        </div>
      </header>

      {activeTab === 'metrics' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-800 p-6 rounded-3xl border border-slate-700">
              <div className="flex items-center gap-2 text-slate-500 mb-2">
                <Users size={16} />
                <span className="text-xs font-bold uppercase">Asistencias Hoy</span>
              </div>
              <p className="text-4xl font-black text-white">{attendance.length}</p>
            </div>
            <div className="bg-slate-800 p-6 rounded-3xl border border-slate-700">
              <div className="flex items-center gap-2 text-slate-500 mb-2">
                <TrendingUp size={16} />
                <span className="text-xs font-bold uppercase">Resultados</span>
              </div>
              <p className="text-4xl font-black text-white">{scores.length}</p>
            </div>
            <div className="bg-slate-800 p-6 rounded-3xl border border-slate-700">
              <div className="flex items-center gap-2 text-slate-500 mb-2">
                <BarChart size={16} />
                <span className="text-xs font-bold uppercase">WODs</span>
              </div>
              <p className="text-4xl font-black text-white">{wods.length}</p>
            </div>
          </section>

          <section className="bg-slate-800 rounded-3xl border border-slate-700 p-6">
            <h3 className="font-black text-white mb-4 flex items-center gap-2 uppercase tracking-tighter italic">
              <TrendingUp className="text-orange-500" /> Tendencia Semanal
            </h3>
            <div className="grid grid-cols-5 gap-2 h-32 items-end">
              {weeklyTrends.map((t, i) => (
                <div key={i} className="bg-slate-900 rounded-t-lg relative group" style={{ height: `${(t.count/15)*100}%` }}>
                  <div className={`absolute inset-0 rounded-t-lg transition-colors ${t.status === 'critical' ? 'bg-red-500/40' : t.status === 'drop' ? 'bg-amber-500/40' : 'bg-orange-500/20'}`}></div>
                  <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[10px] font-bold text-slate-500">{t.day}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {activeTab === 'assistant' && (
        <div className="space-y-6 animate-in fade-in duration-500">
          <section className="bg-slate-800 p-8 rounded-[2rem] border border-slate-700 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <Code className="text-orange-500" />
                  <h2 className="text-xl font-black text-white italic">Procesador de Firebase</h2>
                </div>
                {processedAthletes.length > 0 && (
                    <div className="flex items-center gap-2 bg-indigo-500/10 px-3 py-1 rounded-full border border-indigo-500/20">
                        <ShieldAlert size={14} className="text-indigo-400" />
                        <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Análisis IA Activo</span>
                    </div>
                )}
            </div>
            
            <div className="space-y-4">
              <textarea 
                value={rawJson}
                onChange={(e) => setRawJson(e.target.value)}
                placeholder='[{"nombre": "Carlos", "dias_ausente": 6, "objetivo": "Fuerza", "ultima_nota": "Le dolía la espalda"}]'
                className="w-full h-32 bg-slate-900 border border-slate-700 rounded-2xl p-4 font-mono text-xs text-orange-400 outline-none focus:ring-2 focus:ring-orange-500 placeholder:text-slate-700"
              />
              <button 
                onClick={handleProcessJson}
                className="bg-white text-slate-900 px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-orange-500 hover:text-white transition-all active:scale-95 shadow-xl"
              >
                <Zap size={18} /> Procesar Datos Crudos
              </button>
            </div>

            {processedAthletes.length > 0 && (
              <div className="mt-12 space-y-6">
                <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-700 flex flex-wrap gap-4">
                    <div className="flex flex-col">
                        <span className="text-[10px] text-slate-500 font-bold uppercase">Total Procesados</span>
                        <span className="text-xl font-black text-white">{processedAthletes.length}</span>
                    </div>
                    <div className="flex flex-col">
                        <span className="text-[10px] text-slate-500 font-bold uppercase">Alertas Críticas</span>
                        <span className="text-xl font-black text-red-500">{processedAthletes.filter(a => a.dias_ausente >= 7).length}</span>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {processedAthletes.map((athlete, i) => {
                    const priority = getPriority(athlete.dias_ausente, athlete.ultima_nota);
                    return (
                      <div key={i} className="bg-slate-900 border border-slate-700 p-6 rounded-3xl flex flex-col justify-between group hover:border-orange-500/50 transition-all border-l-4 border-l-orange-600">
                        <div>
                          <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center gap-3">
                              <div className={`p-3 rounded-xl ${athlete.dias_ausente > 5 ? 'bg-red-500/10 text-red-500' : 'bg-orange-500/10 text-orange-500'}`}>
                                <UserX size={20} />
                              </div>
                              <div>
                                <h4 className="font-black text-white text-lg">{athlete.nombre}</h4>
                                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{athlete.dias_ausente} días ausente</p>
                              </div>
                            </div>
                            <span className={`px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-tighter ${priority.color}`}>
                              Prioridad {priority.label}
                            </span>
                          </div>
                          
                          <div className="space-y-2 mb-4">
                             <div className="flex items-center gap-2">
                                <span className="text-[10px] font-bold text-slate-600 uppercase">Objetivo:</span>
                                <span className="text-xs text-slate-300">{athlete.objetivo}</span>
                             </div>
                             {athlete.ultima_nota && (
                                <div className="bg-slate-800/40 p-2 rounded-lg border border-slate-700/50">
                                   <p className="text-[10px] text-slate-400 italic">Nota: "{athlete.ultima_nota}"</p>
                                </div>
                             )}
                          </div>

                          <div className="bg-slate-800/80 p-4 rounded-xl mb-4 border border-slate-700/50 relative">
                             <span className="absolute -top-2 left-3 bg-slate-900 px-2 text-[8px] font-black text-orange-500 uppercase border border-slate-700 rounded">Mensaje Sugerido</span>
                             <p className="text-xs text-slate-300 leading-relaxed italic">"{generateCoachMessage(athlete)}"</p>
                          </div>
                        </div>

                        <button 
                          onClick={() => handleWhatsApp(athlete)}
                          className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-green-600/10 active:scale-95 transition-all"
                        >
                          <MessageCircle size={18} />
                          Lanzar Rescate WhatsApp
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === 'wods' && (
        <div className="animate-in slide-in-from-right duration-300">
             <section className="bg-slate-800 p-6 rounded-3xl border border-slate-700 shadow-xl">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            <CalendarIcon className="text-orange-500" />
                            Programador de Clase
                        </h3>
                        <div className="flex items-center gap-3">
                            <span className="text-sm font-medium text-slate-300 uppercase tracking-widest font-black italic">
                                {currentMonth.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
                            </span>
                            <div className="flex gap-1">
                                <button onClick={() => changeMonth(-1)} className="p-1.5 bg-slate-900 border border-slate-700 rounded-lg hover:bg-slate-700 text-slate-400"><ChevronLeft size={16} /></button>
                                <button onClick={() => changeMonth(1)} className="p-1.5 bg-slate-900 border border-slate-700 rounded-lg hover:bg-slate-700 text-slate-400"><ChevronRight size={16} /></button>
                            </div>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-7 gap-1 md:gap-2">
                        {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map(d => (
                            <div key={d} className="text-center text-[10px] font-bold text-slate-500 uppercase py-2 tracking-widest">{d}</div>
                        ))}
                        {calendarDays.map((d, i) => (
                            <button 
                                key={i} 
                                onClick={() => d && handleDayClick(d.date, d.wod)}
                                disabled={!d}
                                className={`aspect-square relative rounded-xl border flex flex-col items-center justify-center transition-all group overflow-hidden ${
                                    !d 
                                        ? 'bg-transparent border-transparent cursor-default' 
                                        : d.wod 
                                            ? 'bg-orange-500/10 border-orange-500/50 text-orange-500 hover:bg-orange-500/20' 
                                            : 'bg-slate-900/50 border-slate-700 text-slate-500 hover:border-slate-500'
                                }`}
                            >
                                {d && (
                                    <>
                                        <span className="text-xs font-black z-10">{d.day}</span>
                                        {d.wod && (
                                            <div className="absolute inset-0 flex items-end p-1">
                                                <div className="w-full bg-orange-600 h-1 rounded-full"></div>
                                            </div>
                                        )}
                                        {d.wod && (
                                            <div className="hidden md:block absolute inset-0 pt-6 px-1 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900/90 z-20">
                                                <p className="text-[8px] font-black uppercase text-white truncate">{d.wod.title}</p>
                                                <p className="text-[7px] text-orange-500 font-bold">{d.wod.type}</p>
                                                {(() => {
                                                  const now = new Date();
                                                  const [h, m] = d.wod.scheduledTime.split(':').map(Number);
                                                  const publishTime = h * 60 + m;
                                                  const currentTime = now.getHours() * 60 + now.getMinutes();
                                                  const isToday = d.wod.date === new Date().toLocaleDateString('en-CA');
                                                  if (isToday && currentTime < publishTime) {
                                                    return <p className="text-[6px] text-amber-500 font-black uppercase mt-1">Programado: {d.wod.scheduledTime}</p>;
                                                  }
                                                  return null;
                                                })()}
                                            </div>
                                        )}
                                    </>
                                )}
                            </button>
                        ))}
                    </div>

                    <div className="mt-6 flex items-center gap-4 text-xs font-bold text-slate-500">
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded bg-orange-500/20 border border-orange-500/50"></div>
                            <span>Con WOD</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded bg-slate-900/50 border border-slate-700"></div>
                            <span>Vacio</span>
                        </div>
                        <p className="ml-auto italic">Haz clic en un día para programar jeje 💪</p>
                    </div>
                </section>
        </div>
      )}

      {/* WOD Modal */}
      {isWodModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-800 w-full max-w-lg rounded-[2.5rem] border border-slate-700 overflow-hidden shadow-3xl animate-in zoom-in duration-300">
            <div className="p-8 bg-orange-600 flex justify-between items-center">
              <div>
                <h3 className="text-2xl font-black text-white uppercase italic">
                    {editingWod.id ? 'Editar Entrenamiento' : 'Programar WOD'}
                </h3>
                <p className="text-white/80 text-xs font-bold uppercase tracking-widest">
                    Fecha: {selectedDate}
                </p>
              </div>
              <button onClick={() => setIsWodModalOpen(false)} className="text-white hover:rotate-90 transition-transform">
                <X size={24} />
              </button>
            </div>
            
            <div className="p-8 space-y-6 max-h-[70vh] overflow-y-auto">
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 ml-1">Título del WOD</label>
                <input 
                  type="text" 
                  value={editingWod.title}
                  onChange={e => setEditingWod({...editingWod, title: e.target.value})}
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-orange-500 outline-none font-bold"
                  placeholder="Ej: Cindy, Fran, Death by..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 ml-1">Tipo de Estímulo</label>
                  <select 
                    value={editingWod.type}
                    onChange={e => setEditingWod({...editingWod, type: e.target.value as any})}
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-orange-500 outline-none font-bold appearance-none cursor-pointer"
                  >
                    <option value="AMRAP">AMRAP</option>
                    <option value="For Time">For Time</option>
                    <option value="EMOM">EMOM</option>
                    <option value="Strength">Fuerza</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 ml-1">Hora de Publicación</label>
                  <div className="relative">
                    <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 w-4 h-4" />
                    <input 
                      type="time" 
                      value={editingWod.scheduledTime}
                      onChange={e => setEditingWod({...editingWod, scheduledTime: e.target.value})}
                      className="w-full bg-slate-950 border border-slate-800 rounded-2xl pl-10 pr-4 py-4 text-white focus:ring-2 focus:ring-orange-500 outline-none font-bold"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 ml-1">Descripción del Workout</label>
                <textarea 
                  value={editingWod.description}
                  onChange={e => setEditingWod({...editingWod, description: e.target.value})}
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-orange-500 outline-none h-40 resize-none font-mono text-sm leading-relaxed"
                  placeholder="5 Rounds of:&#10;10 Pull-ups&#10;20 Push-ups..."
                />
              </div>

              <div className="flex gap-4 pt-4">
                {saveSuccess ? (
                  <div className="flex-1 bg-green-600 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2 animate-in zoom-in">
                    <Check size={20} /> ¡WOD Guardado!
                  </div>
                ) : (
                  <>
                    {editingWod.id && (
                        <button 
                            onClick={handleDeleteWod}
                            className="bg-red-600/10 text-red-500 hover:bg-red-600 hover:text-white px-6 py-4 rounded-2xl font-black uppercase text-sm transition-all"
                        >
                            <Trash2 size={20} />
                        </button>
                    )}
                    <button 
                      onClick={handleSaveWod}
                      disabled={isSubmitting || !editingWod.title}
                      className="flex-1 bg-white text-slate-950 hover:bg-orange-500 hover:text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest transition-all shadow-xl active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {isSubmitting ? (
                        <div className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        editingWod.id ? 'Actualizar WOD' : 'Publicar WOD'
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
            
            <div className="p-4 bg-slate-900/50 text-center">
                <p className="text-[10px] font-bold text-slate-600 uppercase italic">"¿Qué les vas a poner hoy? No seas tan gacho jeje."</p>
            </div>
          </div>
        </div>
      )}

      <div className="bg-orange-600/10 border border-orange-500/20 p-6 rounded-3xl mt-6">
        <h4 className="text-orange-500 font-bold mb-2 uppercase text-xs tracking-widest flex items-center gap-2">
            <Zap size={14} /> Tips del Director de Retención
        </h4>
        <p className="text-slate-400 text-sm leading-relaxed italic">
          "Un socio que no viene en 7 días ya tiene un pie fuera del box. Pégales al orgullo con el tono de 'Quibo' y recuérdales por qué empezaron. No dejes que se ablanden, coach."
        </p>
      </div>
    </div>
  );
};

export default AdminView;
