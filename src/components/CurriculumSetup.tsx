import React from "react";
import { BookOpen, Sparkles, Clock, Target, Rocket, GraduationCap, RefreshCw, AlertCircle } from "lucide-react";

interface CurriculumSetupProps {
  onGenerate: (config: {
    duration: number;
    level: string;
    hoursPerDay: number;
    learningFocus: string;
    topics: string[];
  }) => Promise<void>;
  isGenerating: boolean;
  errorMsg: string | null;
}

const AVAILABLE_TOPICS = [
  "Python Language Fundamentals",
  "Numpy Dimensional Array Ops",
  "Pandas Structured Data Analysis",
  "Matplotlib Data Visualization",
  "Django Full-Stack Web Development",
  "AI & Machine Learning Core Models",
  "Deep Learning & Neural Network Frameworks"
];

export function CurriculumSetup({ onGenerate, isGenerating, errorMsg }: CurriculumSetupProps) {
  const [duration, setDuration] = React.useState<number>(75);
  const [level, setLevel] = React.useState<string>("beginner");
  const [hoursPerDay, setHoursPerDay] = React.useState<number>(2);
  const [learningFocus, setLearningFocus] = React.useState<string>("balanced");
  const [selectedTopics, setSelectedTopics] = React.useState<string[]>(AVAILABLE_TOPICS);

  const toggleTopic = (topic: string) => {
    if (selectedTopics.includes(topic)) {
      if (selectedTopics.length > 2) {
        setSelectedTopics(selectedTopics.filter(t => t !== topic));
      }
    } else {
      setSelectedTopics([...selectedTopics, topic]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate({
      duration,
      level,
      hoursPerDay,
      learningFocus,
      topics: selectedTopics,
    });
  };

  return (
    <div className="max-w-2xl mx-auto my-6" id="curriculum-setup-panel">
      <div className="bg-white rounded-2xl border border-slate-250 shadow-md p-6 md:p-8 space-y-6 md:space-y-8 animate-fade-in relative overflow-hidden">
        {/* Absolute Background Accent */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-indigo-50 to-transparent rounded-bl-full pointer-events-none opacity-60" />

        <div className="space-y-2 text-center md:text-left relative">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Empowered by Gemini AI
          </div>
          <h2 className="text-2xl md:text-3xl font-bold font-sans text-slate-900 tracking-tight flex items-center justify-center md:justify-start gap-2.5">
            <GraduationCap className="w-8 h-8 text-indigo-650" />
            Personalized Curriculum Studio
          </h2>
          <p className="text-slate-550 text-sm md:text-base max-w-xl">
            Configure your technical study parameters. Our AI tutor will design a daily structured roadmap matching your exact levels and objectives.
          </p>
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2.5 p-4 rounded-xl bg-red-50 text-red-800 text-sm border border-red-155 animate-shake">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Setup Error:</span> {errorMsg}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 md:space-y-7 relative">
          {/* Duration Configuration */}
          <div className="space-y-3">
            <label className="text-sm font-semibold text-slate-800 flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-600" />
              Target Study Timeframe (60 to 90 Days)
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[60, 75, 90].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDuration(d)}
                  className={`py-3 px-4 rounded-xl text-sm font-medium border transition-all flex flex-col items-center justify-center gap-1 ${
                    duration === d
                      ? "border-indigo-600 bg-indigo-50/50 text-indigo-850 ring-2 ring-indigo-600/10"
                      : "border-slate-200 hover:border-slate-350 hover:bg-slate-50 text-slate-650"
                  }`}
                  id={`btn-dur-${d}`}
                >
                  <span className="text-lg font-bold">{d} Days</span>
                  <span className="text-[10px] uppercase tracking-wider opacity-85">
                    {d === 60 ? "Fast track" : d === 75 ? "Balanced" : "Deep dive"}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Level Selector */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                <Target className="w-4 h-4 text-blue-600" />
                Starting Baseline Standard
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full rounded-xl border border-slate-250 bg-white p-3 text-sm text-slate-700 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 transition-shadow"
                id="select-level-standard"
              >
                <option value="absolute beginner">Absolute Beginner (Starting from scratch)</option>
                <option value="junior engineer">Junior Engineer (Know loops and syntax, need mastery)</option>
                <option value="intermediate specialist">Intermediate Specialist (Upgrading to Advanced Frameworks)</option>
              </select>
            </div>

            {/* Daily Commitment */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                <Clock className="w-4 h-4 text-purple-600" />
                Daily Hour Allocation Commitment
              </label>
              <select
                value={hoursPerDay}
                onChange={(e) => setHoursPerDay(parseInt(e.target.value))}
                className="w-full rounded-xl border border-slate-250 bg-white p-3 text-sm text-slate-700 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 transition-shadow"
                id="select-hours-commitment"
              >
                <option value="1">1 Hour per day (Light study / busy schedule)</option>
                <option value="2">2 Hours per day (Deep focus practice)</option>
                <option value="3">3+ Hours per day (Full-immersion learning)</option>
              </select>
            </div>
          </div>

          {/* Learning Focus Style */}
          <div className="space-y-3">
            <label className="text-sm font-semibold text-slate-800 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-rose-500" />
              Syllabus Structural Accent
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: "balanced", label: "Balanced", desc: "Equal conceptual & project time" },
                { id: "practical", label: "Strictly Practical", desc: "Heavily project & code focused" },
                { id: "theoretical", label: "Engineering Depth", desc: "Theory, algorithms, architectural reviews" }
              ].map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => setLearningFocus(style.id)}
                  className={`p-3 rounded-xl text-left border transition-all flex flex-col justify-between h-20 ${
                    learningFocus === style.id
                      ? "border-pink-500 bg-pink-50/20 text-slate-900 ring-2 ring-pink-500/10"
                      : "border-slate-200 hover:border-slate-350 hover:bg-slate-50 text-slate-650"
                  }`}
                  id={`btn-focus-${style.id}`}
                >
                  <span className="text-xs font-semibold">{style.label}</span>
                  <span className="text-[10px] text-slate-500 leading-tight block">{style.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Toggle learning topics checkbox elements */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-800">
                Core Domains of Mastery Included
              </label>
              <span className="text-[11px] text-indigo-650 font-medium bg-indigo-50 px-2 py-0.5 rounded">
                {selectedTopics.length} included
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {AVAILABLE_TOPICS.map((topic, index) => {
                const isSelected = selectedTopics.includes(topic);
                return (
                  <button
                    key={index}
                    type="button"
                    onClick={() => toggleTopic(topic)}
                    className={`flex items-center gap-3 p-3 rounded-xl border text-left text-xs md:text-sm transition-all ${
                      isSelected
                        ? "border-emerald-500 bg-emerald-50/10 text-slate-850"
                        : "border-slate-150 bg-slate-50/50 text-slate-450 opacity-70"
                    }`}
                    id={`btn-topic-${index}`}
                  >
                    <div
                      className={`w-4 h-4 shrink-0 rounded flex items-center justify-center border transition-all ${
                        isSelected
                          ? "border-emerald-500 bg-emerald-500 text-white"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {isSelected && (
                        <svg className="w-2.5 h-2.5 stroke-2 fill-none stroke-current" viewBox="0 0 24 24">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </div>
                    <span className="font-medium truncate">{topic.split(" ")[0]} <span className="opacity-80 font-normal">({topic.split(" ").slice(1).join(" ")})</span></span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Big Action Submit */}
          <div className="pt-3">
            <button
              type="submit"
              disabled={isGenerating}
              className="relative w-full py-3.5 px-6 rounded-xl text-white font-semibold text-sm md:text-base tracking-wide shadow-lg cursor-pointer bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-800 hover:from-indigo-700 hover:to-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-all transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:pointer-events-none disabled:transform-none flex items-center justify-center gap-2"
              id="submit-build-curriculum"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>Synthesizing Syllabus... (Takes 5-8s)</span>
                </>
              ) : (
                <>
                  <Rocket className="w-5 h-5" />
                  <span>Generate AI Learning Roadmap</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
