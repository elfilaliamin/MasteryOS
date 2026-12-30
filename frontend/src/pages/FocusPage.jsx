import { useState, useEffect, useMemo } from 'react';
import {
  Zap,
  Check,
  Flame,
  Plus,
  CheckCircle2,
  Clock,
  Calendar,
  AlertTriangle,
  Sun,
  Sunset,
  Moon,
  Sparkles,
  Trophy,
  Play,
  Pause,
  RotateCcw,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { formatDateKey, calculateHabitStats } from '../utils/habitUtils';

const TIME_ICONS = {
  morning: Sun,
  afternoon: Sunset,
  evening: Moon,
  anytime: Zap,
};

const TIME_LABELS = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
  anytime: 'Anytime',
};

const PRIORITY_BADGES = {
  URGENT: { label: 'Urgent', bg: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20' },
  HIGH: { label: 'High', bg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' },
  MEDIUM: { label: 'Medium', bg: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20' },
  LOW: { label: 'Low', bg: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20' },
};

const PRIORITY_ORDER = { URGENT: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };

const POMODORO_DEFAULT_SECONDS = 25 * 60;

export const FocusPage = ({
  tasks = [],
  habits = [],
  categories = [],
  goals = [],
  courses = [],
  onStatusChange,
  onEditTask,
  onToggleHabit,
  onOpenNewTask,
  onOpenNewHabit,
  isLoading = false,
}) => {
  const [filter, setFilter] = useState('ALL'); // 'ALL' | 'HABITS' | 'TASKS' | 'PENDING' | 'DONE'
  const [timerSeconds, setTimerSeconds] = useState(POMODORO_DEFAULT_SECONDS);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [showTimer, setShowTimer] = useState(false);

  // Focus Timer interval: depends strictly on isTimerRunning to avoid interval recreation loops
  useEffect(() => {
    if (!isTimerRunning) return;

    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const toggleTimer = () => {
    if (!isTimerRunning && timerSeconds === 0) {
      setTimerSeconds(POMODORO_DEFAULT_SECONDS);
      setIsTimerRunning(true);
    } else {
      setIsTimerRunning((prev) => !prev);
    }
  };

  const resetTimer = () => {
    setIsTimerRunning(false);
    setTimerSeconds(POMODORO_DEFAULT_SECONDS);
  };

  const timerFormatted = useMemo(() => {
    const mins = Math.floor(timerSeconds / 60);
    const secs = timerSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [timerSeconds]);

  const todayKey = formatDateKey(new Date());

  // Formatted date string for header
  const todayFormatted = useMemo(() => {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    }).format(new Date());
  }, []);

  // Process today's habits (exclude paused habits)
  const enrichedHabits = useMemo(() => {
    return habits
      .filter((h) => !h.is_paused)
      .map((h) => {
        const stats = calculateHabitStats(h.completed_dates || h.history || []);
        return {
          ...h,
          isCompletedToday: stats.isCompletedToday,
          currentStreak: stats.currentStreak,
          totalCompletions: stats.totalCompletions,
        };
      });
  }, [habits]);

  // Determine tasks for today's focus:
  // Includes overdue tasks, tasks explicitly due today, in-progress tasks, or high/urgent tasks,
  // and for completed tasks ONLY ones finished today.
  const enrichedTasks = useMemo(() => {
    return tasks.map((t) => {
      const isCompleted = t.status === 'COMPLETED';
      let isDueToday = false;
      let isOverdue = false;

      if (t.due_date) {
        const dueDateKey = formatDateKey(t.due_date);
        if (dueDateKey === todayKey) {
          isDueToday = true;
        } else if (dueDateKey < todayKey && !isCompleted) {
          isOverdue = true;
        }
      }

      // Check if task was completed today
      let isFinishedToday = false;
      if (isCompleted) {
        const completionDate = t.completed_at || t.updated_at;
        isFinishedToday = completionDate ? formatDateKey(completionDate) === todayKey : true;
      }

      const assignedGoal = goals.find((g) => g.id === t.goal_id);
      const assignedCourse = courses.find((c) => c.id === t.course_id);
      const assignedCategory = categories.find((c) => c.id === t.category_id);

      return {
        ...t,
        isCompleted,
        isDueToday,
        isOverdue,
        isFinishedToday,
        assignedGoal,
        assignedCourse,
        assignedCategory,
      };
    });
  }, [tasks, todayKey, goals, courses, categories]);

  // High priority / relevant tasks for today's focus mode
  const focusTasks = useMemo(() => {
    const filtered = enrichedTasks.filter((t) => {
      // Completed tasks: ONLY show ones finished today
      if (t.isCompleted) {
        return t.isFinishedToday;
      }
      // Active tasks
      return t.isDueToday || t.isOverdue || t.status === 'IN_PROGRESS' || t.priority === 'URGENT' || t.priority === 'HIGH' || !t.due_date;
    });

    return filtered.sort((a, b) => {
      // 1. Move completed tasks to the end of the list
      if (a.isCompleted !== b.isCompleted) {
        return a.isCompleted ? 1 : -1;
      }

      // 2. Sort by due date (earlier due dates first; tasks with due dates before tasks without due dates)
      if (a.due_date && b.due_date) {
        const timeDiff = new Date(a.due_date) - new Date(b.due_date);
        if (timeDiff !== 0) return timeDiff;
      } else if (a.due_date && !b.due_date) {
        return -1;
      } else if (!a.due_date && b.due_date) {
        return 1;
      }

      // 3. Sort by priority (URGENT > HIGH > MEDIUM > LOW)
      const prioA = PRIORITY_ORDER[a.priority] || 2;
      const prioB = PRIORITY_ORDER[b.priority] || 2;
      if (prioA !== prioB) {
        return prioB - prioA;
      }

      // Fallback: newest created first
      return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    });
  }, [enrichedTasks]);

  // Metrics for Today
  const totalHabitsCount = enrichedHabits.length;
  const completedHabitsCount = enrichedHabits.filter((h) => h.isCompletedToday).length;

  const totalTasksCount = focusTasks.length;
  const completedTasksCount = focusTasks.filter((t) => t.isCompleted).length;

  const totalItemsCount = totalHabitsCount + totalTasksCount;
  const totalCompletedCount = completedHabitsCount + completedTasksCount;
  const progressPercent = totalItemsCount > 0 ? Math.round((totalCompletedCount / totalItemsCount) * 100) : 0;

  // Filtered items
  const displayHabits = useMemo(() => {
    if (filter === 'TASKS') return [];
    return enrichedHabits;
  }, [enrichedHabits, filter]);

  const displayTasks = useMemo(() => {
    if (filter === 'HABITS') return [];
    return focusTasks;
  }, [focusTasks, filter]);

  // Whether desktop layout splits habits and tasks side-by-side
  const isSplitLayout = filter === 'ALL' && displayHabits.length > 0 && displayTasks.length > 0;

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6 animate-pulse">
        <div className="h-32 rounded-3xl bg-white/70 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-6" />
        <div className="h-11 rounded-2xl bg-slate-200/80 dark:bg-slate-800/80 w-full max-w-md mx-auto" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 rounded-2xl bg-white/70 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800" />
            ))}
          </div>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 rounded-2xl bg-white/70 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-3 sm:py-6 space-y-6 pb-24 select-none">
      {/* Top Banner Card - Stacks on mobile, 3-column layout on desktop */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-white to-teal-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/20 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-7 shadow-sm transition-all">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-teal-500/10 text-teal-700 dark:text-teal-400 border border-teal-500/20 uppercase tracking-wider">
                <Zap size={13} className="text-teal-600 dark:text-teal-400 fill-teal-500/20" />
                Focus Mode
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                {todayFormatted}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              Today's Execution Queue
            </h1>
          </div>

          {/* Focus Timer Toggle */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowTimer((prev) => !prev)}
              className={`h-9 px-3 text-xs font-bold rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer ${
                showTimer || isTimerRunning
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
              }`}
            >
              <Clock size={14} className={isTimerRunning ? 'animate-spin' : ''} />
              <span>{isTimerRunning ? timerFormatted : 'Focus Timer'}</span>
            </button>
          </div>
        </div>

        {/* Collapsible Focus Timer Widget */}
        {showTimer && (
          <div className="mb-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 flex flex-col sm:flex-row items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                <Clock size={20} />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Pomodoro Focus Timer</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">25 minutes of deep undistracted execution</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-2xl font-black text-slate-900 dark:text-slate-100 tracking-wider">
                {timerFormatted}
              </span>
              <button
                type="button"
                onClick={toggleTimer}
                className={`p-2 rounded-xl text-white font-bold cursor-pointer transition-all ${
                  isTimerRunning ? 'bg-amber-600 hover:bg-amber-700' : 'bg-[#0d8a72] hover:bg-[#086f5b]'
                }`}
                aria-label={isTimerRunning ? 'Pause timer' : 'Start timer'}
              >
                {isTimerRunning ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <button
                type="button"
                onClick={resetTimer}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
                title="Reset timer"
              >
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
        )}

        {/* Progress & Stat Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {/* Main Progress Bar & Metrics */}
          <div className="md:col-span-2 space-y-2">
            <div className="flex items-baseline justify-between">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100">
                  {totalCompletedCount}
                  <span className="text-base sm:text-lg font-bold text-slate-400 dark:text-slate-500">
                    /{totalItemsCount}
                  </span>
                </span>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Completed Today
                </span>
              </div>
              <span className="text-base font-black text-[#0d8a72] dark:text-teal-400">
                {progressPercent}%
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-200/50 dark:border-slate-700/50">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0d8a72] via-emerald-500 to-teal-400 transition-all duration-500 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              {progressPercent === 100 && totalItemsCount > 0 ? (
                <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                  <Sparkles size={13} /> All daily objectives crushed! Outstanding discipline today.
                </span>
              ) : progressPercent > 50 ? (
                'Over halfway through today’s checklist! Maintain the momentum.'
              ) : progressPercent === 50 ? (
                'Halfway through today’s checklist! Keep going.'
              ) : totalItemsCount === 0 ? (
                'No items scheduled yet. Add your first task or habit to focus on today.'
              ) : (
                'Check items off as you finish them to build your daily streak.'
              )}
            </p>
          </div>

          {/* Quick Snapshot cards on Desktop */}
          <div className="grid grid-cols-2 gap-2.5 pt-1 md:pt-0">
            <div className="p-3 rounded-2xl bg-white/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between">
              <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-xs font-bold">
                <CheckCircle2 size={14} className="text-[#0d8a72] dark:text-teal-400" />
                <span>Tasks</span>
              </div>
              <span className="text-xl font-black text-slate-900 dark:text-slate-100">
                {completedTasksCount} <span className="text-xs text-slate-400 font-bold">/ {totalTasksCount}</span>
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-white/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between">
              <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-xs font-bold">
                <Flame size={14} className="text-amber-500" />
                <span>Habits</span>
              </div>
              <span className="text-xl font-black text-slate-900 dark:text-slate-100">
                {completedHabitsCount} <span className="text-xs text-slate-400 font-bold">/ {totalHabitsCount}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Segmented Filter Pills */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 overflow-x-auto no-scrollbar w-full sm:w-auto">
          {[
            { id: 'ALL', label: 'All Today', count: totalItemsCount },
            { id: 'TASKS', label: 'Tasks', count: totalTasksCount },
            { id: 'HABITS', label: 'Habits', count: totalHabitsCount },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`flex-1 sm:flex-initial py-1.5 px-3 rounded-xl text-xs font-bold transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs border border-slate-200/80 dark:border-slate-700'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  filter === tab.id
                    ? 'bg-teal-500/10 text-teal-700 dark:text-teal-400 font-extrabold'
                    : 'bg-slate-200/60 dark:bg-slate-700/60 text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Quick count indicator */}
        <span className="hidden sm:inline-block text-xs font-semibold text-slate-400 dark:text-slate-500">
          {(() => {
            const count = displayTasks.length + displayHabits.length;
            return `Showing ${count} ${count === 1 ? 'item' : 'items'}`;
          })()}
        </span>
      </div>

      {/* Main Content Layout: Stacks on mobile, 2-column on desktop when both habits and tasks exist */}
      <div className={`grid grid-cols-1 ${isSplitLayout ? 'lg:grid-cols-2 lg:gap-8 lg:items-start' : ''} gap-6`}>
        {/* Tasks Column / Section */}
        {displayTasks.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-[#0d8a72] dark:text-teal-400" />
                Action Tasks ({completedTasksCount}/{totalTasksCount})
              </h2>
              {onOpenNewTask && (
                <button
                  type="button"
                  onClick={onOpenNewTask}
                  className="text-[11px] font-bold text-[#0d8a72] dark:text-teal-400 hover:underline cursor-pointer"
                >
                  + Add Task
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {displayTasks.map((task) => {
                const isDone = task.isCompleted;
                const priorityInfo = PRIORITY_BADGES[task.priority] || PRIORITY_BADGES.MEDIUM;

                return (
                  <div
                    key={task.id}
                    onClick={() => onEditTask?.(task)}
                    className={`group relative flex items-start gap-3 p-3.5 sm:p-4 rounded-2xl border transition-all duration-200 cursor-pointer ${
                      isDone
                        ? 'bg-slate-50/60 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-800/50 text-slate-400 dark:text-slate-500'
                        : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-teal-500/50 shadow-xs hover:shadow-md'
                    }`}
                  >
                    {/* Large tactile checkbox */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onStatusChange?.(task.id, isDone ? 'TODO' : 'COMPLETED');
                      }}
                      className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center transition-all cursor-pointer shrink-0 border ${
                        isDone
                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                          : 'border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/80 group-hover:border-[#0d8a72]'
                      }`}
                      aria-label={`Toggle ${task.title}`}
                    >
                      {isDone && <Check size={14} strokeWidth={3} className="animate-scale-in" />}
                    </button>

                    {/* Task Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start gap-2 flex-wrap min-w-0">
                        <p
                          className={`text-sm font-bold transition-colors break-words [overflow-wrap:anywhere] min-w-0 ${
                            isDone
                              ? 'line-through text-slate-400 dark:text-slate-500 font-medium'
                              : 'text-slate-900 dark:text-slate-100 group-hover:text-[#0d8a72] dark:group-hover:text-teal-400'
                          }`}
                        >
                          {task.title}
                        </p>

                        {/* Priority Pill */}
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md border uppercase tracking-wider shrink-0 ${priorityInfo.bg}`}
                        >
                          {priorityInfo.label}
                        </span>
                      </div>

                      {/* Full Task Description */}
                      {task.description && (
                        <p
                          className={`text-xs mt-1.5 leading-relaxed whitespace-pre-wrap break-words ${
                            isDone
                              ? 'line-through text-slate-400/80 dark:text-slate-500'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {task.description}
                        </p>
                      )}

                      {/* Metadata Chips (Category, Goal, Course, Due Date) */}
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        {task.isOverdue && !isDone && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 px-1.5 py-0.5 rounded-md">
                            <AlertTriangle size={10} /> Overdue
                          </span>
                        )}

                        {task.isDueToday && !isDone && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/30 px-1.5 py-0.5 rounded-md">
                            <Calendar size={10} /> Due Today
                          </span>
                        )}

                        {task.due_date && !task.isDueToday && !task.isOverdue && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/80 px-1.5 py-0.5 rounded-md">
                            <Calendar size={10} /> {new Date(task.due_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                          </span>
                        )}

                        {isDone && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 px-1.5 py-0.5 rounded-md">
                            <Check size={10} strokeWidth={3} /> Finished Today
                          </span>
                        )}

                        {task.assignedCategory && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: task.assignedCategory.color || '#0d8a72' }}
                            />
                            {task.assignedCategory.name}
                          </span>
                        )}

                        {task.assignedGoal && (
                          <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium truncate max-w-[140px]">
                            🎯 {task.assignedGoal.title}
                          </span>
                        )}

                        {task.assignedCourse && (
                          <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-medium truncate max-w-[140px]">
                            🎓 {task.assignedCourse.title}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Habits Column / Section */}
        {displayHabits.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Flame size={14} className="text-amber-500" />
                Daily Habits ({completedHabitsCount}/{totalHabitsCount})
              </h2>
              {onOpenNewHabit && (
                <button
                  type="button"
                  onClick={onOpenNewHabit}
                  className="text-[11px] font-bold text-[#0d8a72] dark:text-teal-400 hover:underline cursor-pointer"
                >
                  + Add Habit
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {displayHabits.map((habit) => {
                const isDone = habit.isCompletedToday;
                const TimeIcon = TIME_ICONS[habit.time_of_day] || Zap;

                return (
                  <div
                    key={habit.id}
                    onClick={() => onToggleHabit?.(habit.id)}
                    className={`group relative flex items-center gap-3 p-3.5 sm:p-4 rounded-2xl border transition-all duration-200 cursor-pointer ${
                      isDone
                        ? 'bg-teal-50/40 dark:bg-teal-950/10 border-teal-200/60 dark:border-teal-900/40 text-slate-500 dark:text-slate-400'
                        : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-teal-500/50 shadow-xs hover:shadow-md'
                    }`}
                  >
                    {/* Large tactile checkbox */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleHabit?.(habit.id);
                      }}
                      className={`w-7 h-7 rounded-xl flex items-center justify-center transition-all cursor-pointer shrink-0 border ${
                        isDone
                          ? 'bg-[#0d8a72] border-[#0d8a72] text-white shadow-xs'
                          : 'border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/80 group-hover:border-[#0d8a72]'
                      }`}
                      aria-label={`Toggle ${habit.title}`}
                    >
                      {isDone && <Check size={16} strokeWidth={3} className="animate-scale-in" />}
                    </button>

                    {/* Habit Icon Badge */}
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 shadow-xs"
                      style={{
                        backgroundColor: `${habit.color || '#0d8a72'}18`,
                        border: `1px solid ${habit.color || '#0d8a72'}30`,
                      }}
                    >
                      {habit.icon || '🔥'}
                    </div>

                    {/* Habit Details */}
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-bold truncate transition-colors ${
                          isDone
                            ? 'line-through text-slate-400 dark:text-slate-500 font-medium'
                            : 'text-slate-900 dark:text-slate-100 group-hover:text-[#0d8a72] dark:group-hover:text-teal-400'
                        }`}
                      >
                        {habit.title}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                          <TimeIcon size={11} />
                          {TIME_LABELS[habit.time_of_day] || 'Anytime'}
                        </span>
                        {habit.description && (
                          <span className="text-[11px] text-slate-400 truncate max-w-[200px] hidden sm:inline">
                            • {habit.description}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Streak badge */}
                    <div className="shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/40 text-amber-700 dark:text-amber-400 font-bold text-xs">
                      <Flame size={13} className="fill-amber-500 text-amber-500" />
                      <span>{habit.currentStreak || 0}d</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Empty State when zero items match */}
      {displayHabits.length === 0 && displayTasks.length === 0 && (
        <div className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-center space-y-4 max-w-lg mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 flex items-center justify-center mx-auto shadow-xs">
            <Trophy size={26} />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {filter === 'TASKS'
                ? 'No action tasks due today'
                : filter === 'HABITS'
                ? 'No habits scheduled for today'
                : 'Your Focus list is clear'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Focus Mode isolates what needs execution today, keeping distractions at zero.
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 pt-2">
            {onOpenNewTask && (
              <Button size="sm" variant="primary" onClick={onOpenNewTask} className="rounded-xl text-xs gap-1.5">
                <Plus size={14} /> Add Task
              </Button>
            )}
            {onOpenNewHabit && (
              <Button size="sm" variant="outline" onClick={onOpenNewHabit} className="rounded-xl text-xs gap-1.5">
                <Plus size={14} /> Add Habit
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
