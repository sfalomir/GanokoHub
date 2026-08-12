
import React from 'react';
import { AttendanceRecord } from '../types';
import { ClipboardList, CalendarCheck } from 'lucide-react';

interface AttendanceViewProps {
  attendance: AttendanceRecord[];
  // Added username property to match App.tsx usage
  username: string;
}

const AttendanceView: React.FC<AttendanceViewProps> = ({ attendance, username }) => {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-black text-white flex items-center gap-3">
        <ClipboardList className="text-orange-500 w-8 h-8" />
        Mi Asistencia
      </h1>

      <div className="bg-slate-800 rounded-3xl border border-slate-700 overflow-hidden">
        <div className="p-6 border-b border-slate-700 bg-slate-800/50">
           <p className="text-slate-400 text-sm">Has asistido a <span className="text-white font-bold">{attendance.length}</span> clases este periodo.</p>
        </div>
        <div className="divide-y divide-slate-700">
          {attendance.length > 0 ? (
            attendance.map(record => (
              <div key={record.id} className="p-6 flex items-center justify-between hover:bg-slate-700/30 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="bg-green-500/10 p-3 rounded-2xl">
                    <CalendarCheck className="text-green-500" />
                  </div>
                  <div>
                    <p className="font-bold text-white">{record.className}</p>
                    <p className="text-xs text-slate-500">{record.date}</p>
                  </div>
                </div>
                <span className="text-xs font-bold uppercase tracking-widest text-slate-500 bg-slate-900 px-3 py-1 rounded-full border border-slate-700">
                  Completado
                </span>
              </div>
            ))
          ) : (
            <div className="p-12 text-center text-slate-500">
               No hay registros de asistencia todavía.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AttendanceView;
