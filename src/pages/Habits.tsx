import React from 'react';
import { useProactiveData } from '../hooks/useProactiveData';
import { Card, CardContent } from '../components/ui/card';
import { Flame } from 'lucide-react';

export default function Habits() {
  const { habits } = useProactiveData();

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Habits</h1>
          <p className="text-slate-400 mt-1">Build and track consistent routines.</p>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {habits.map(habit => (
          <Card key={habit.id}>
            <CardContent className="p-6">
              <h3 className="font-semibold text-slate-200">{habit.title}</h3>
              <div className="flex items-center gap-2 mt-4 text-sm font-medium text-amber-400 bg-amber-500/10 px-3 py-1.5 rounded-lg w-fit">
                <Flame size={16} /> {habit.streak} Day Streak
              </div>
            </CardContent>
          </Card>
        ))}
        {habits.length === 0 && (
          <p className="text-slate-500">No habits created yet.</p>
        )}
      </div>
    </div>
  );
}
