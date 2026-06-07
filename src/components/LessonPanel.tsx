import React from "react";
import { DayTask } from "../types";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { BookOpen, CheckCircle, Flame, Star, Target } from "lucide-react";

interface LessonPanelProps {
  dayTask: DayTask;
  activeDay: number;
  totalDays: number;
}

export function LessonPanel({ dayTask, activeDay, totalDays }: LessonProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col md:flex-row relative" id="lesson-panel-card">
      {/* Visual Accent Column */}
      <div className="w-full md:w-3 border-b-4 md:border-b-0 md:border-r-4 border-indigo-600 bg-indigo-50/40 shrink-0" />

      {/* Main Content Areas */}
      <div className="p-5 md:p-7 flex-1 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="bg-indigo-50 text-indigo-700 text-[10.5px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                Day {dayTask.dayNumber} of {totalDays}
              </span>
              <span className="bg-rose-50 text-rose-700 text-[10.5px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
                <Flame className="w-3 h-3 inline" />
                {dayTask.difficulty}
              </span>
            </div>
            <h3 className="text-xl md:text-2xl font-black font-sans text-slate-900 tracking-tight leading-snug mt-1">
              {dayTask.title}
            </h3>
            <p className="text-xs text-indigo-750 font-medium flex items-center gap-1">
              <Target className="w-3.5 h-3.5" />
              Focus Field: <span className="underline">{dayTask.topic}</span>
            </p>
          </div>
        </div>

        {/* Master Explanation Text Block with Syntax Highlighting */}
        <div className="prose max-w-none space-y-4">
          <h4 className="text-sm font-bold uppercase tracking-wider text-slate-400 mt-2 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-600" />
            Concepts & Implementation Guidelines
          </h4>
          <MarkdownRenderer content={dayTask.explanation} />
        </div>

        {/* Focus Checklist Block */}
        {dayTask.checklist && dayTask.checklist.length > 0 && (
          <div className="bg-slate-50/50 rounded-xl p-4 md:p-5 border border-slate-150 space-y-3">
            <h4 className="text-sm font-bold text-slate-800 flex items-center gap-1.5 label-checklist">
              <CheckCircle className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
              Strategic Takeaways checklist
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
              {dayTask.checklist.map((item, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs md:text-sm text-slate-600" id={`checklist-item-${idx}`}>
                  <div className="mt-1 rounded-full bg-emerald-100 p-0.5">
                    <Star className="w-2.5 h-2.5 text-emerald-650 inline fill-current" />
                  </div>
                  <span className="leading-normal">{item}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Support loose type declaration if interface naming issues appear
interface LessonProps {
  dayTask: DayTask;
  activeDay: number;
  totalDays: number;
}
export default LessonPanel;
