import React from "react";
import { Curriculum, CurriculumBlock, Milestone } from "../types";
import { Check, Calendar, ChevronRight, Award, Flag, MapPin, Play, RefreshCw, Search, X } from "lucide-react";

interface CurriculumMapProps {
  curriculum: Curriculum;
  currentDay: number;
  completedDays: number[];
  onSelectDay: (day: number) => void;
  activeDay: number;
  onReset: () => void;
}

export function CurriculumMap({
  curriculum,
  currentDay,
  completedDays,
  onSelectDay,
  activeDay,
  onReset
}: CurriculumMapProps) {
  const [showFullMap, setShowFullMap] = React.useState<boolean>(true);
  const [searchQuery, setSearchQuery] = React.useState<string>("");

  const totalDays = curriculum.blocks[curriculum.blocks.length - 1]?.endDay || 75;
  const progressPercent = Math.round((completedDays.length / totalDays) * 100) || 0;

  // Helper matching function for search
  const getDayTopicAndBlock = (dayNum: number) => {
    const block = curriculum.blocks.find((b) => dayNum >= b.startDay && dayNum <= b.endDay);
    let topicName = "";
    if (block && block.topics && block.topics.length > 0) {
      const topicIndex = (dayNum - block.startDay) % block.topics.length;
      topicName = block.topics[topicIndex] || block.name;
    } else {
      topicName = "Core Study Session";
    }
    return { block, topicName };
  };

  // Memoize search query matches
  const { matchingDays, hasActiveQuery } = React.useMemo(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return { matchingDays: [], hasActiveQuery: false };
    
    const query = trimmed.toLowerCase();
    const matches: { dayNum: number; topic: string; blockName: string }[] = [];
    
    for (let dayNum = 1; dayNum <= totalDays; dayNum++) {
      const { block, topicName } = getDayTopicAndBlock(dayNum);
      const matchesDay = dayNum.toString() === query;
      const matchesTopic = topicName.toLowerCase().includes(query);
      const matchesBlock = block ? block.name.toLowerCase().includes(query) || block.description.toLowerCase().includes(query) : false;
      
      if (matchesDay || matchesTopic || matchesBlock) {
        matches.push({
          dayNum,
          topic: topicName,
          blockName: block?.name || ""
        });
      }
    }
    return { matchingDays: matches, hasActiveQuery: true };
  }, [searchQuery, curriculum, totalDays]);

  // Active Block computation
  const activeBlock = curriculum.blocks.find(
    (b) => activeDay >= b.startDay && activeDay <= b.endDay
  ) || curriculum.blocks[0];

  // Helper to check standard states
  const getDayState = (dayIdx: number) => {
    const isCompleted = completedDays.includes(dayIdx);
    const isToday = currentDay === dayIdx;
    const isActiveSelected = activeDay === dayIdx;

    return { isCompleted, isToday, isActiveSelected };
  };


  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 shadow-sm space-y-6" id="curriculum-roadmap-map">
      {/* Visual Header / Progress Stats */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-indigo-700 uppercase tracking-widest flex items-center gap-1.5">
            <Award className="w-4 h-4" />
            Your Learning Odyssey
          </div>
          <h3 className="text-xl font-bold font-sans text-slate-950 truncate max-w-xl">
            {curriculum.title}
          </h3>
          <p className="text-xs text-slate-500 max-w-lg truncate">
            {curriculum.description}
          </p>
        </div>

        <button
          onClick={onReset}
          className="text-xs font-medium text-slate-500 hover:text-red-600 border border-slate-200 hover:border-red-200 px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 shrink-0 self-start md:self-center"
          id="btn-reset-timeline"
        >
          <RefreshCw className="w-3 h-3" />
          <span>Reset Path</span>
        </button>
      </div>

      {/* Progress Scoreboard Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-50/50 p-4 rounded-xl border border-slate-100">
        <div className="text-center md:text-left p-1.5">
          <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">Completion rate</div>
          <div className="text-xl md:text-2xl font-black text-rose-600 mt-1">{progressPercent}%</div>
          <div className="text-[10px] text-slate-500 mt-0.5">{completedDays.length} of {totalDays} steps done</div>
        </div>
        <div className="text-center md:text-left p-1.5 border-l border-slate-100">
          <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">My active day</div>
          <div className="text-xl md:text-2xl font-black text-slate-900 mt-1">Day {currentDay}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Ready for dynamic task {currentDay}</div>
        </div>
        <div className="text-center md:text-left p-1.5 border-l border-slate-100 col-span-2">
          <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">Current concentration</div>
          <div className="text-sm font-semibold text-slate-850 mt-1.5 truncate max-w-xs block">
            {activeBlock?.name || "Initializing..."}
          </div>
          <div className="text-[10px] text-indigo-700 font-medium">
            Active Study Scope: Days {activeBlock?.startDay} - {activeBlock?.endDay}
          </div>
        </div>
      </div>

      {/* Modern Horizontal Progress Fill */}
      <div className="space-y-1.5">
        <div className="flex justify-between items-center text-xs">
          <span className="font-semibold text-slate-850">Curriculum Journey Progression</span>
          <span className="font-bold text-slate-500">{completedDays.length}/{totalDays} Days Completed</span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200">
          <div
            className="bg-indigo-650 h-full rounded-full transition-all duration-500 relative"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Dynamic Search / Topic Filter Panel */}
      <div className="relative" id="curriculum-topics-search-bar">
        <div className="relative rounded-xl border border-slate-200 bg-slate-50/50 p-1 flex items-center gap-2 focus-within:ring-2 focus-within:ring-indigo-650/10 focus-within:border-indigo-600 transition-all">
          <div className="flex items-center pl-3 text-slate-400">
            <Search className="w-4 h-4 text-slate-400" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search learning topics (e.g., Pandas, Numpy, Django, PyTorch, Day index)..."
            className="w-full bg-transparent border-none outline-none py-2 text-xs md:text-sm text-slate-800 placeholder-slate-400"
            id="search-topics-input"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="p-1 px-2.5 rounded-lg text-xs text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-all font-semibold flex items-center gap-1 shrink-0"
              title="Clear Search"
            >
              <X className="w-3.5 h-3.5 text-slate-500" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {/* Live Filter Matched Results Dialog */}
        {hasActiveQuery && (
          <div className="mt-2.5 bg-slate-50 border border-indigo-100 rounded-xl p-4 space-y-2.5 animate-fade-in text-xs max-h-56 overflow-y-auto">
            <div className="flex items-center justify-between font-bold text-slate-755">
              <span className="flex items-center gap-1.5 text-indigo-800">
                <Search className="w-3.5 h-3.5 text-indigo-600" />
                Roadmap Topic Matches ({matchingDays.length})
              </span>
              <button 
                onClick={() => setSearchQuery("")}
                className="text-slate-400 hover:text-slate-600 font-normal hover:underline"
              >
                Clear Results
              </button>
            </div>
            {matchingDays.length === 0 ? (
              <div className="text-slate-400 py-2 text-center italic">
                No matching topics, blocks or days found. Try seeking "Pandas", "Django", "Deep learning", or Day index values.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                {matchingDays.map((item) => (
                  <button
                    key={item.dayNum}
                    onClick={() => {
                      onSelectDay(item.dayNum);
                    }}
                    className={`flex items-start gap-2.5 p-2 rounded-lg border text-left transition-all ${
                      activeDay === item.dayNum
                        ? "bg-indigo-650 text-white border-indigo-700 shadow-sm font-semibold"
                        : "bg-white text-slate-700 border-slate-150 hover:border-slate-350"
                    }`}
                    id={`search-match-${item.dayNum}`}
                  >
                    <span className={`w-6 h-6 rounded flex items-center justify-center font-bold text-[10px] shrink-0 ${
                      activeDay === item.dayNum ? "bg-white/20 text-white" : "bg-indigo-50 text-indigo-700"
                    }`}>
                      D{item.dayNum}
                    </span>
                    <div className="min-w-0 pr-1">
                      <div className="font-bold truncate text-[11px]">
                        {item.topic}
                      </div>
                      <div className={`text-[9.5px] truncate ${activeDay === item.dayNum ? "text-indigo-150 animate-pulse" : "text-slate-450"}`}>
                        {item.blockName}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Responsive Grid Map Calendar */}
      <div>
        <div className="flex items-center justify-between mb-3.5">
          <h4 className="text-sm font-bold text-slate-850 flex items-center gap-1.5">
            <Calendar className="w-4.5 h-4.5 text-slate-600" />
            Interactive Curriculum Grid Index
          </h4>
          <button
            onClick={() => setShowFullMap(!showFullMap)}
            className="text-xs text-indigo-650 font-semibold hover:underline"
            id="toggle-map-collapse"
          >
            {showFullMap ? "Collapse Grid" : "Expand Grid"}
          </button>
        </div>

        {showFullMap && (
          <div className="space-y-4 animate-fade-in">
            {/* Index Grid */}
            <div className="grid grid-cols-6 sm:grid-cols-10 md:grid-cols-15 xl:grid-cols-20 gap-2 overflow-y-auto max-h-56 p-1">
              {Array.from({ length: totalDays }, (_, i) => {
                const dayNum = i + 1;
                const { isCompleted, isToday, isActiveSelected } = getDayState(dayNum);
                
                // Active matching search logic
                const isMatched = !hasActiveQuery || matchingDays.some((m) => m.dayNum === dayNum);

                // Custom box classes based on day context
                let styleClasses = "border text-xs flex flex-col items-center justify-center h-10 w-full rounded-lg cursor-pointer font-sans transition-all ";

                if (isActiveSelected) {
                  styleClasses += "bg-indigo-650 text-white border-indigo-700 font-bold scale-[1.05] ring-4 ring-indigo-600/10 shadow";
                } else if (isCompleted) {
                  styleClasses += "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100 font-semibold";
                } else if (isToday) {
                  styleClasses += "bg-blue-50 text-blue-800 border-blue-400 font-bold animate-pulse-light";
                } else {
                  styleClasses += "bg-white text-slate-600 border-slate-200 hover:border-slate-400 hover:bg-slate-50";
                }

                if (hasActiveQuery) {
                  if (isMatched) {
                    styleClasses += " ring-2 ring-indigo-500/20 border-indigo-500 scale-[1.02] font-semibold";
                  } else {
                    styleClasses += " opacity-25 scale-[0.96] saturate-[50%]";
                  }
                }

                return (
                  <button
                    key={dayNum}
                    onClick={() => onSelectDay(dayNum)}
                    className={styleClasses}
                    title={`Day ${dayNum}`}
                    id={`grid-day-btn-${dayNum}`}
                  >
                    <span>{dayNum}</span>
                    {isCompleted && <Check className="w-2.5 h-2.5 mt-0.5 text-emerald-600 font-black" />}
                    {isToday && !isActiveSelected && <Play className="w-2 h-2 mt-0.5 text-blue-600 border-none" />}
                  </button>
                );
              })}
            </div>

            {/* Grid Colors Legend */}
            <div className="flex items-center flex-wrap gap-4 text-[10.5px] font-medium text-slate-500 border-t border-slate-50 pt-2.5">
              <span className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-emerald-50 border border-emerald-250 inline-block" />
                Completed Tasks
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-blue-50 border border-blue-400 inline-block" />
                Current Active Day Target
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-indigo-650 border border-indigo-750 inline-block" />
                Active Selected Task (Tap other grids to select)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-white border border-slate-200 inline-block" />
                Future Chapters
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Curriculum Blocks and milestones */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
        {/* Stage Blocks List */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Chapters & Blocks Overview</h4>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {curriculum.blocks.map((block) => {
              const isActive = activeDay >= block.startDay && activeDay <= block.endDay;
              const isPast = activeDay > block.endDay;
              
              // Validate search query match for curriculum blocks
              const blockMatches = !hasActiveQuery || 
                block.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                block.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                block.topics.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));

              return (
                <div
                  key={block.id}
                  onClick={() => onSelectDay(block.startDay)}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-all flex items-start gap-2.5 ${
                    isActive
                      ? "bg-indigo-50/20 border-indigo-400 ring-1 ring-indigo-400/10"
                      : "bg-white border-slate-150 hover:border-slate-300"
                  } ${!blockMatches ? "opacity-30 border-dashed scale-[0.98] saturate-[30%]" : "scale-[1.01]"}`}
                  id={`block-overview-${block.id}`}
                >
                  {isPast ? (
                    <div className="mt-0.5 rounded-full bg-emerald-100 p-0.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    </div>
                  ) : isActive ? (
                    <div className="mt-0.5 rounded-full bg-indigo-100 p-0.5 text-indigo-700 font-bold text-xs shrink-0 w-4.5 h-4.5 flex items-center justify-center animate-pulse">
                      •
                    </div>
                  ) : (
                    <div className="mt-0.5 w-4 h-4 rounded-full border border-slate-300 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-2">
                      <span className="truncate">{block.name}</span>
                      <span className="shrink-0 text-[10px] text-slate-400 ml-auto bg-slate-100 px-1.5 py-0.5 rounded">Days {block.startDay}-{block.endDay}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 line-clamp-1">
                      {block.description}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Milestones timeline */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Major Milestones Target Timeline</h4>
          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {curriculum.milestones.map((milestone, idx) => {
              const isPassed = completedDays.includes(milestone.day) || currentDay > milestone.day;
              
              // Validate search query match for milestones
              const milestoneMatches = !hasActiveQuery ||
                milestone.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                milestone.description.toLowerCase().includes(searchQuery.toLowerCase());

              return (
                <div
                  key={idx}
                  onClick={() => onSelectDay(milestone.day)}
                  className={`flex gap-3 text-left group cursor-pointer transition-all ${
                    !milestoneMatches ? "opacity-30 saturate-[30%] scale-[0.98]" : "scale-[1.01]"
                  }`}
                  id={`milestone-timeline-${idx}`}
                >
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0 font-bold transition-all ${
                        isPassed
                          ? "bg-amber-100 text-amber-800 border border-amber-300 shadow-sm"
                          : "bg-slate-100 text-slate-400 border border-slate-200"
                      }`}
                    >
                      <Flag className="w-3.5 h-3.5" />
                    </div>
                    {idx < curriculum.milestones.length - 1 && (
                      <div className="w-0.5 bg-slate-150 grow h-full my-1 min-h-[16px]" />
                    )}
                  </div>
                  <div className="pb-3 text-xs flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-850 p-0 text-xs text-slate-900 group-hover:text-indigo-650">
                        {milestone.title}
                      </span>
                      <span className="bg-amber-50 text-amber-800 border-amber-200 border px-1.5 py-0.5 rounded text-[9.5px] font-semibold shrink-0">
                        Day {milestone.day} Benchmark
                      </span>
                    </div>
                    <p className="text-slate-500 mt-0.5 leading-relaxed text-[10.5px]">
                      {milestone.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
