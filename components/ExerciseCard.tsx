import React from 'react';
import { Exercise } from '../types';
import { Play, Clock, Info } from 'lucide-react';

interface ExerciseCardProps {
  exercise: Exercise;
  onClick: (exercise: Exercise) => void;
  isActive: boolean;
}

const ExerciseCard: React.FC<ExerciseCardProps> = ({ exercise, onClick, isActive }) => {
  return (
    <div 
      onClick={() => onClick(exercise)}
      className={`
        relative overflow-hidden rounded-xl p-5 cursor-pointer transition-all duration-300 border
        ${isActive 
          ? 'bg-indigo-50 border-indigo-500 shadow-lg shadow-indigo-500/20' 
          : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50 hover:shadow-md'
        }
      `}
    >
      <div className="flex justify-between items-start mb-2">
        <h3 className="text-lg font-bold text-slate-800">{exercise.title}</h3>
        <span className={`
          text-xs px-2 py-1 rounded-full font-medium
          ${exercise.difficulty === '初级' ? 'bg-emerald-100 text-emerald-700' : ''}
          ${exercise.difficulty === '中级' ? 'bg-amber-100 text-amber-700' : ''}
          ${exercise.difficulty === '高级' ? 'bg-rose-100 text-rose-700' : ''}
        `}>
          {exercise.difficulty}
        </span>
      </div>
      
      <p className="text-slate-500 text-sm mb-4 line-clamp-2">{exercise.description}</p>
      
      <div className="flex items-center justify-between text-xs text-slate-500">
        <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
                <Clock size={14} /> {exercise.durationMinutes} min
            </span>
             <span className="flex items-center gap-1 uppercase">
                <Info size={14} /> {exercise.category}
            </span>
        </div>
        
        <button 
          className={`
            p-2 rounded-full transition-colors
            ${isActive ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400 hover:bg-indigo-600 hover:text-white'}
          `}
        >
          <Play size={16} fill="currentColor" />
        </button>
      </div>
    </div>
  );
};

export default ExerciseCard;