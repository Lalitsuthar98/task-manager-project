import { useMemo, useState } from "react";
import api from "../axois";

const COLOR_MAP = {
  0: "bg-slate-100 text-slate-500 border border-slate-200/90 hover:border-slate-400",
  1: "bg-emerald-200 text-emerald-950 border border-emerald-300",
  2: "bg-emerald-500 text-white border border-emerald-600 shadow-xs",
  3: "bg-emerald-700 text-white border border-emerald-800 shadow-xs",
};

function getTodayDDMMYYYY() {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export default function StreakBoard({ goal, onGoalUpdated, onGoalDeleted }) {
  const todayStr = useMemo(() => getTodayDDMMYYYY(), []);

  const initialDay = useMemo(() => {
    const foundToday = goal.days.find((d) => d.date === todayStr);
    return foundToday ? foundToday.dayNumber : 1;
  }, [goal._id]);

  const [selectedDayNum, setSelectedDayNum] = useState(initialDay);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newDuration, setNewDuration] = useState(goal.totalDays);
  const [busyTaskId, setBusyTaskId] = useState(null);

  // Inline rename state
  const [editingTaskTitle, setEditingTaskTitle] = useState(null);
  const [editedValue, setEditedValue] = useState("");

  const activeDay =
    goal.days.find((d) => d.dayNumber === selectedDayNum) || goal.days[0];

  // Streak Calculations (>= 50% daily target counts as a streak day)
  const { currentStreak, bestStreak } = useMemo(() => {
    let best = 0;
    let running = 0;
    for (const day of goal.days) {
      if (day.stats.dailyPercentage >= 50) {
        running++;
        if (running > best) best = running;
      } else {
        running = 0;
      }
    }

    let current = 0;
    const todayIdx = goal.days.findIndex((d) => d.date === todayStr);
    const endIdx = todayIdx !== -1 ? todayIdx : goal.days.length - 1;
    for (let i = endIdx; i >= 0; i--) {
      if (goal.days[i].stats.dailyPercentage >= 50) {
        current++;
      } else if (i !== endIdx) {
        break;
      }
    }
    return { currentStreak: current, bestStreak: best };
  }, [goal.days, todayStr]);

  // SVG Circular Ring Math
  const pct = goal.overallProgress.percentage;
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  const handleToggleTask = async (taskId) => {
    setBusyTaskId(taskId);
    try {
      const res = await api.patch(
        `/goals/${goal._id}/days/${activeDay.dayNumber}/tasks/${taskId}/toggle`
      );
      onGoalUpdated(res.data.goal);
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleCompleteAllToday = async () => {
    const undoneTasks = activeDay.tasks.filter((t) => !t.isDone);
    if (undoneTasks.length === 0) return;

    let latestGoal = goal;
    for (const t of undoneTasks) {
      const res = await api.patch(
        `/goals/${goal._id}/days/${activeDay.dayNumber}/tasks/${t._id}/toggle`
      );
      latestGoal = res.data.goal;
    }
    onGoalUpdated(latestGoal);
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const res = await api.post(`/goals/${goal._id}/tasks`, {
      title: newTaskTitle,
      applyFromDay: activeDay.dayNumber,
    });
    setNewTaskTitle("");
    onGoalUpdated(res.data.goal);
  };

  const handleSaveRename = async (oldTitle) => {
    if (!editedValue.trim() || editedValue.trim() === oldTitle) {
      setEditingTaskTitle(null);
      return;
    }
    const res = await api.patch(`/goals/${goal._id}/tasks`, {
      oldTitle,
      newTitle: editedValue.trim(),
      fromDay: activeDay.dayNumber,
    });
    setEditingTaskTitle(null);
    onGoalUpdated(res.data.goal);
  };

  const handleDeleteTask = async (title) => {
    const res = await api.delete(`/goals/${goal._id}/tasks`, {
      data: { title, fromDay: activeDay.dayNumber },
    });
    onGoalUpdated(res.data.goal);
  };

  const handleUpdateDuration = async (e) => {
    e.preventDefault();
    const res = await api.patch(`/goals/${goal._id}/duration`, {
      totalDays: Number(newDuration),
    });
    if (selectedDayNum > Number(newDuration)) setSelectedDayNum(1);
    onGoalUpdated(res.data.goal);
  };

  const handleDeleteGoal = async () => {
    if (!window.confirm(`Delete "${goal.title}" permanently?`)) return;
    await api.delete(`/goals/${goal._id}`);
    onGoalDeleted(goal._id);
  };

  return (
    <div className="space-y-6">
      {/* 1. Hero Header + Circular Progress Ring + 4 KPI Cards */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-6">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            {/* Circular Progress Ring */}
            <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
              <svg className="w-16 h-16 -rotate-90" viewBox="0 0 60 60">
                <circle
                  cx="30"
                  cy="30"
                  r={radius}
                  stroke="currentColor"
                  strokeWidth="5"
                  fill="transparent"
                  className="text-slate-100"
                />
                <circle
                  cx="30"
                  cy="30"
                  r={radius}
                  stroke="currentColor"
                  strokeWidth="5"
                  fill="transparent"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  className="text-emerald-500 transition-all duration-500"
                />
              </svg>
              <span className="absolute text-xs font-extrabold text-slate-900">
                {pct}%
              </span>
            </div>

            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  {goal.title}
                </h2>
                <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase tracking-wide">
                  {goal.goalType}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Starts <span className="font-semibold text-slate-700">{goal.startDate}</span> •{" "}
                {goal.totalDays} Days Sprint
              </p>
            </div>
          </div>

          <button
            onClick={handleDeleteGoal}
            className="text-xs font-semibold text-red-600 bg-red-50/70 hover:bg-red-600 hover:text-white border border-red-200 px-3.5 py-2 rounded-xl transition cursor-pointer"
          >
            Delete Goal
          </button>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/70">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Overall Goal
            </p>
            <p className="text-xl font-extrabold text-slate-900 mt-1">
              {pct}%
            </p>
            <p className="text-xs text-slate-500">
              {goal.overallProgress.completedTasks} / {goal.overallProgress.totalTasks} tasks
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200/70">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
              Day {activeDay.dayNumber} Focus
            </p>
            <p className="text-xl font-extrabold text-emerald-700 mt-1">
              {activeDay.stats.dailyPercentage}%
            </p>
            <p className="text-xs text-emerald-600/80">
              {activeDay.stats.completedTasks} / {activeDay.stats.totalTasks} completed
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/70">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Current Streak
            </p>
            <p className="text-xl font-extrabold text-slate-900 mt-1">
              {currentStreak}{" "}
              <span className="text-xs font-medium text-slate-500">days</span>
            </p>
            <p className="text-xs text-slate-500">≥ 50% daily goal</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/70">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Best Streak
            </p>
            <p className="text-xl font-extrabold text-slate-900 mt-1">
              {bestStreak}{" "}
              <span className="text-xs font-medium text-slate-500">days</span>
            </p>
            <p className="text-xs text-slate-500">Longest run</p>
          </div>
        </div>
      </div>

      {/* 2. LeetCode-Style Consistency Heatmap */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Daily Streak Board
            </h3>
            <p className="text-xs text-slate-500">
              Click any day block to view or update its daily tasks
            </p>
          </div>

          {/* Color Intensity Legend */}
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200/70">
            <span>Less</span>
            <span className="w-3.5 h-3.5 rounded bg-slate-100 border border-slate-300" />
            <span className="w-3.5 h-3.5 rounded bg-emerald-200" />
            <span className="w-3.5 h-3.5 rounded bg-emerald-500" />
            <span className="w-3.5 h-3.5 rounded bg-emerald-700" />
            <span>More</span>
          </div>
        </div>

        <div className="grid grid-cols-7 sm:grid-cols-10 gap-2 pt-1">
          {goal.days.map((day) => {
            const isSelected = day.dayNumber === activeDay.dayNumber;
            const isToday = day.date === todayStr;

            return (
              <button
                key={day.dayNumber}
                onClick={() => {
                  setSelectedDayNum(day.dayNumber);
                  setEditingTaskTitle(null);
                }}
                title={`Day ${day.dayNumber} (${day.date}) • ${day.stats.completedTasks}/${day.stats.totalTasks} (${day.stats.dailyPercentage}%)`}
                className={`relative aspect-square rounded-xl flex flex-col items-center justify-center text-xs font-bold transition-all cursor-pointer ${
                  COLOR_MAP[day.stats.colorLevel]
                } ${
                  isSelected
                    ? "ring-2 ring-offset-2 ring-slate-900 scale-105 z-10"
                    : "hover:scale-105"
                }`}
              >
                <span>D{day.dayNumber}</span>
                {isToday && (
                  <span
                    title="Today"
                    className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-white"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Selected Day Checklist + Task CRUD + Sprint Resizer */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-5">
        <div className="flex flex-wrap justify-between items-center gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-lg font-bold text-slate-900">
                Day {activeDay.dayNumber}
              </h4>
              <span className="text-xs font-medium text-slate-400">
                ({activeDay.date})
              </span>
              {activeDay.date === todayStr && (
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 rounded-md">
                  Today
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {activeDay.tasks.some((t) => !t.isDone) && (
              <button
                onClick={handleCompleteAllToday}
                className="text-xs font-semibold text-slate-600 hover:text-emerald-700 bg-slate-100 hover:bg-emerald-50 px-3 py-1.5 rounded-lg transition cursor-pointer"
              >
                Mark All Done
              </button>
            )}
            <span className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Today: {activeDay.stats.completedTasks}/{activeDay.stats.totalTasks} (
              {activeDay.stats.dailyPercentage}%)
            </span>
          </div>
        </div>

        {/* Interactive Task Cards */}
        {activeDay.tasks.length === 0 ? (
          <p className="text-sm text-slate-400 py-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
            No tasks for Day {activeDay.dayNumber}. Add one below!
          </p>
        ) : (
          <ul className="space-y-2.5">
            {activeDay.tasks.map((task) => {
              const isEditing = editingTaskTitle === task.title;

              return (
                <li
                  key={task._id}
                  className={`group flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-all ${
                    task.isDone
                      ? "bg-emerald-50/40 border-emerald-200/80"
                      : "bg-white border-slate-200 hover:border-slate-300 shadow-2xs"
                  }`}
                >
                  {isEditing ? (
                    <div className="flex items-center gap-2 flex-1">
                      <input
                        type="text"
                        value={editedValue}
                        onChange={(e) => setEditedValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleSaveRename(task.title);
                          if (e.key === "Escape") setEditingTaskTitle(null);
                        }}
                        autoFocus
                        className="flex-1 px-3 py-1.5 text-sm border border-emerald-400 rounded-lg focus:outline-none"
                      />
                      <button
                        onClick={() => handleSaveRename(task.title)}
                        className="text-xs font-semibold bg-emerald-600 text-white px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingTaskTitle(null)}
                        className="text-xs font-semibold text-slate-500 px-2 py-1.5 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <label className="flex items-center gap-3.5 cursor-pointer flex-1 select-none">
                        <input
                          type="checkbox"
                          checked={task.isDone}
                          disabled={busyTaskId === task._id}
                          onChange={() => handleToggleTask(task._id)}
                          className="w-5 h-5 rounded-md accent-emerald-600 cursor-pointer"
                        />
                        <span
                          className={`text-sm font-medium transition ${
                            task.isDone
                              ? "line-through text-slate-400"
                              : "text-slate-800"
                          }`}
                        >
                          {task.title}
                        </span>
                      </label>

                      <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition">
                        <button
                          onClick={() => {
                            setEditingTaskTitle(task.title);
                            setEditedValue(task.title);
                          }}
                          className="text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 px-2.5 py-1 rounded-lg transition cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteTask(task.title)}
                          className="text-xs font-medium text-red-500 hover:text-red-700 hover:bg-red-50 px-2.5 py-1 rounded-lg transition cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {/* Add Task Form */}
        <form onSubmit={handleAddTask} className="flex gap-2.5 pt-1">
          <input
            type="text"
            placeholder={`New task (adds from Day ${activeDay.dayNumber} onward)...`}
            className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
          />
          <button
            type="submit"
            className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-xs transition cursor-pointer shrink-0"
          >
            + Add Task
          </button>
        </form>

        {/* Change Goal Days Footer */}
        <form
          onSubmit={handleUpdateDuration}
          className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100"
        >
          <span className="text-xs font-medium text-slate-500">
            Change Goal Days (e.g., 40 → 21 or 14 days):
          </span>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="1"
              max="365"
              value={newDuration}
              onChange={(e) => setNewDuration(e.target.value)}
              className="border border-slate-200 bg-slate-50 px-3 py-1.5 rounded-xl w-20 text-sm font-bold text-slate-800 text-center focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              Update Days
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}