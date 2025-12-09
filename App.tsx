import React, { useState } from 'react';
import { EXERCISES } from './constants';
import { Exercise, ExerciseCategory } from './types';
import ExerciseCard from './components/ExerciseCard';
import VocalTrainer from './components/VocalTrainer';
import { Mic2, Music2, Activity, Zap, Sparkles, Flame } from 'lucide-react';

const CATEGORIES = [
  { id: 'ALL', label: '全部', icon: Sparkles },
  { id: ExerciseCategory.WARMUP, label: '热身激活', icon: Zap },
  { id: ExerciseCategory.BREATH, label: '气息控制', icon: Activity },
  { id: ExerciseCategory.SCALES, label: '音准音阶', icon: Music2 },
  { id: ExerciseCategory.AGILITY, label: '机能拓展', icon: Mic2 },
  { id: ExerciseCategory.POWER, label: '力量爆发', icon: Flame },
];

const App: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null);

  const filteredExercises = selectedCategory === 'ALL' 
    ? EXERCISES 
    : EXERCISES.filter(ex => ex.category === selectedCategory);

  if (activeExercise) {
    return <VocalTrainer exercise={activeExercise} onBack={() => setActiveExercise(null)} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-indigo-200">
      {/* Sidebar / Top Navigation for Mobile */}
      <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-lg border-b border-slate-200 p-4 shadow-sm">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="bg-gradient-to-br from-indigo-600 to-purple-700 p-2 rounded-lg shadow-md">
              <Mic2 size={24} className="text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
                声乐大师 AI
              </h1>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Vocal Master</p>
            </div>
          </div>
          <button className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1.5 rounded-full transition-colors border border-slate-200 font-medium">
             设置
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 pb-24">
        {/* Welcome Section */}
        <div className="mb-8 mt-4">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">你好, 练习生 👋</h2>
          <p className="text-slate-500">准备好今天的嗓音训练了吗？坚持每天练习 15 分钟。</p>
        </div>

        {/* Category Filters */}
        <div className="flex gap-3 overflow-x-auto pb-4 mb-6 scrollbar-hide">
          {CATEGORIES.map(cat => {
            const Icon = cat.icon;
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`
                  flex items-center gap-2 px-4 py-2.5 rounded-full whitespace-nowrap text-sm font-medium transition-all
                  ${isSelected 
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' 
                    : 'bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-900 border border-slate-200'}
                `}
              >
                <Icon size={16} />
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Exercise Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredExercises.map(ex => (
            <ExerciseCard
              key={ex.id}
              exercise={ex}
              isActive={false}
              onClick={setActiveExercise}
            />
          ))}
          
          {filteredExercises.length === 0 && (
             <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-xl border border-dashed border-slate-200">
                 <p>该分类下暂无练习课程</p>
             </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="fixed bottom-0 w-full bg-white/90 border-t border-slate-200 p-3 text-center text-xs text-slate-400 backdrop-blur-sm">
        <p>© 2024 VocalMaster AI. Powered by Google Gemini.</p>
      </footer>
    </div>
  );
};

export default App;