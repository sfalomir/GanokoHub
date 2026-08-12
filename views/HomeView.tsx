
import React, { useEffect, useState } from 'react';
import { WOD, AttendanceRecord } from '../types';
import { Dumbbell, Calendar, Info, CheckCircle2, Lock, Clock, Activity, Zap, Trophy, Target, Quote } from 'lucide-react';
import { generateWorkoutSummary } from '../services/geminiService';
import { supabase, getSessionUser } from '../lib/supabase';

interface HomeViewProps {
  wod?: WOD;
  attendance: AttendanceRecord[];
  username: string;
  mainGoal: string;
}

const HomeView: React.FC<HomeViewProps> = ({ wod, attendance, username, mainGoal }) => {
  const [summary, setSummary] = useState<string>('');
  const [checkedIn, setCheckedIn] = useState(false);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  const classTimes = {
    morning: ['5:30 AM', '6:00 AM', '7:00 AM', '8:00 AM', '9:00 AM'],
    afternoon: ['4:30 PM', '5:30 PM', '6:30 PM', '7:30 PM']
  };

  useEffect(() => {
    if (wod) {
      const fetchSummary = async () => {
        setSummary('Analizando estímulo del WOD...');
        const s = await generateWorkoutSummary(wod.description);
        setSummary(s);
      };
      fetchSummary();
    }
  }, [wod]);

  useEffect(() => {
    const sync = async () => {
      const user = await getSessionUser();
      const today = new Date().toISOString().split('T')[0];
      const alreadyPresent = attendance.find((a) => a.date === today && a.userId === user?.id);
      if (alreadyPresent) {
        setCheckedIn(true);
        const timePart = alreadyPresent.className.replace('CrossFit ', '');
        setSelectedTime(timePart);
      }
    };
    void sync();
  }, [attendance]);

  const handleCheckIn = async () => {
    if (checkedIn || !selectedTime) return;
    const user = await getSessionUser();
    if (!user) return;

    const { error } = await supabase.from('attendance').insert({
      user_id: user.id,
      user_name: username,
      date: new Date().toISOString().split('T')[0],
      class_name: `CrossFit ${selectedTime}`,
    });

    if (error) {
      console.error('Error saving attendance:', error);
      return;
    }
    setCheckedIn(true);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-4xl font-extrabold tracking-tight text-white">
            ¡Quibo, <span className="text-orange-500">{username}</span>! 💪
          </h1>
          <p className="text-slate-400 font-medium italic">"No te ablandes hoy, coach te observa jeje."</p>
        </div>
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800/50 backdrop-blur-md rounded-2xl border border-slate-700/50 shadow-sm transition-all hover:border-orange-500/30">
          <Calendar className="w-5 h-5 text-orange-500" />
          <span className="text-sm font-bold text-slate-200 uppercase tracking-tighter">
            {new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
          </span>
        </div>
      </header>

      {/* Cuadro de Objetivos Claros */}
      <section className="bg-gradient-to-br from-indigo-900/40 to-slate-900 border border-indigo-500/20 p-6 rounded-[2rem] shadow-xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none group-hover:scale-110 transition-transform duration-700">
           <Target size={120} />
        </div>
        <div className="relative z-10 flex items-start gap-4">
          <div className="bg-indigo-500/20 p-3 rounded-2xl text-indigo-400">
            <Target size={24} />
          </div>
          <div className="space-y-2">
            <h3 className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em]">Tu Objetivo Sagrado</h3>
            <p className="text-white font-bold text-lg leading-snug italic">
              "{mainGoal}"
            </p>
            <div className="flex items-center gap-2 text-slate-500 text-[10px] font-bold uppercase tracking-widest pt-1">
               <Quote size={10} className="rotate-180" />
               Acuérdate por qué empezaste, atleta.
            </div>
          </div>
        </div>
      </section>

      {!wod ? (
        <section className="bg-slate-800/40 rounded-[2rem] p-16 text-center border-2 border-slate-700/50 border-dashed">
          <div className="bg-slate-900 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
            <Lock className="text-slate-600 w-10 h-10" />
          </div>
          <h2 className="text-2xl font-black text-white mb-2 uppercase italic tracking-tighter">Pizarra Reservada</h2>
          <p className="text-slate-400 max-w-sm mx-auto leading-relaxed">
            El entrenamiento se revelará automáticamente a las 05:00 AM. 
            ¡Aprovecha para descansar y mentalizarte!
          </p>
        </section>
      ) : (
        <section className="group relative">
          <div className="absolute -inset-1 bg-gradient-to-r from-orange-600 to-amber-600 rounded-[2.5rem] blur opacity-10 group-hover:opacity-20 transition duration-1000"></div>
          
          <div className="relative bg-slate-800 rounded-[2rem] overflow-hidden border border-slate-700 shadow-2xl transition-all duration-300">
            <div className="bg-gradient-to-r from-orange-600 to-amber-600 p-8 flex justify-between items-center overflow-hidden">
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-2">
                  <Activity className="w-4 h-4 text-white/80" />
                  <span className="text-xs font-black text-white/90 uppercase tracking-[0.2em]">Workout of the Day</span>
                </div>
                <h2 className="text-4xl font-black text-white tracking-tight drop-shadow-md">
                  {wod.title}
                </h2>
              </div>
              <Dumbbell className="text-white/20 w-24 h-24 absolute -right-4 -bottom-4 rotate-12" />
            </div>

            <div className="p-8 space-y-8">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-700/50 flex flex-col justify-center">
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1">Categoría</span>
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-500" />
                    <p className="text-xl font-black text-white">{wod.type}</p>
                  </div>
                </div>
                <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-700/50 flex flex-col justify-center">
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1">Publicado</span>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-orange-500" />
                    <p className="text-xl font-black text-white">{wod.scheduledTime}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                   <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Info className="w-4 h-4 text-orange-500" />
                    Whiteboard
                  </h3>
                </div>
                <div className="bg-slate-900 border-2 border-slate-700 rounded-2xl p-6 shadow-inner relative font-mono text-lg text-slate-100 leading-relaxed tracking-tight">
                  <pre className="whitespace-pre-wrap">{wod.description}</pre>
                </div>
              </div>

              {summary && (
                <div className="bg-indigo-600/10 border border-indigo-500/20 p-5 rounded-2xl flex gap-4">
                   <Zap className="w-5 h-5 text-indigo-400 flex-shrink-0" />
                   <div className="space-y-1">
                      <h4 className="text-indigo-400 text-xs font-black uppercase tracking-widest">IA Coach Strategy</h4>
                      <p className="text-slate-300 text-sm italic leading-relaxed">{summary}</p>
                   </div>
                </div>
              )}

              <div className="space-y-6 pt-4 border-t border-slate-700/50">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Registra tu Sesión</h3>
                    {selectedTime && !checkedIn && (
                       <span className="text-[10px] font-bold text-orange-500 animate-pulse uppercase">¡Horario Seleccionado!</span>
                    )}
                  </div>
                  
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-tight">Turno Mañana</p>
                      <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
                        {classTimes.morning.map(time => (
                          <button
                            key={time}
                            disabled={checkedIn}
                            onClick={() => setSelectedTime(time)}
                            className={`py-2 px-1 rounded-xl text-xs font-bold border transition-all duration-200 ${
                              selectedTime === time 
                                ? 'bg-orange-600 border-orange-400 text-white shadow-lg shadow-orange-500/30 scale-[1.02]' 
                                : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200'
                            }`}
                          >
                            {time}
                          </button>
                        ))}
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-tight">Turno Tarde</p>
                      <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
                        {classTimes.afternoon.map(time => (
                          <button
                            key={time}
                            disabled={checkedIn}
                            onClick={() => setSelectedTime(time)}
                            className={`py-2 px-1 rounded-xl text-xs font-bold border transition-all duration-200 ${
                              selectedTime === time 
                                ? 'bg-orange-600 border-orange-400 text-white shadow-lg shadow-orange-500/30 scale-[1.02]' 
                                : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200'
                            }`}
                          >
                            {time}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <button 
                  onClick={handleCheckIn}
                  disabled={!selectedTime && !checkedIn}
                  className={`w-full py-5 rounded-[1.25rem] font-black text-lg uppercase tracking-widest flex items-center justify-center gap-3 transition-all duration-300 ${
                    checkedIn 
                      ? 'bg-green-600/10 text-green-500 cursor-default border border-green-600/30' 
                      : !selectedTime 
                        ? 'bg-slate-700 text-slate-500 cursor-not-allowed border border-slate-600/50'
                        : 'bg-white text-slate-900 hover:bg-orange-50 hover:scale-[1.01] active:scale-[0.98] shadow-xl shadow-white/5'
                  }`}
                >
                  {checkedIn ? <CheckCircle2 className="w-6 h-6" /> : null}
                  {checkedIn ? `Confirmado: Clase ${selectedTime}` : 'Confirmar Check-In'}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="grid grid-cols-3 gap-4">
        {[
          { label: 'Racha', value: '5', sub: 'Días', icon: Zap, color: 'text-orange-500' },
          { label: 'Clases', value: attendance.filter(a => a.userName === username).length.toString(), sub: 'Mes', icon: Activity, color: 'text-indigo-500' },
          { label: 'Records', value: '3', sub: 'Fuerza', icon: Trophy, color: 'text-amber-500' },
        ].map((stat, i) => (
          <div key={i} className="bg-slate-800/60 p-5 rounded-[1.5rem] border border-slate-700/50 text-center flex flex-col items-center gap-1 group transition-all hover:border-slate-600">
            <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">{stat.label}</span>
            <span className="text-3xl font-black text-white">{stat.value}</span>
            <span className="text-[10px] text-slate-600 font-bold">{stat.sub}</span>
          </div>
        ))}
      </section>
      
      <footer className="py-8 text-center">
         <p className="text-slate-600 text-[10px] font-bold uppercase tracking-[0.3em]">Built for {username} by BoxHub HUB</p>
      </footer>
    </div>
  );
};

export default HomeView;
