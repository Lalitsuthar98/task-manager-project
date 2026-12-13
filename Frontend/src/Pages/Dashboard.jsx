import { useEffect, useState } from "react";
import api from "../axois";
import StreakBoard from "../components/StreakBoard";

function toDDMMYYYY(isoDate) {
  if (!isoDate) return "";
  const [yyyy, mm, dd] = isoDate.split("-");
  return `${dd}-${mm}-${yyyy}`;
}

export default function Dashboard({ user, onLogout }) {
  const [goals, setGoals] = useState([]);
  const [selectedGoalId, setSelectedGoalId] = useState(null);
  const [profileStats, setProfileStats] = useState(null);
  const [showProfile, setShowProfile] = useState(false);

  // Create Goal Form State
  const [goalType, setGoalType] = useState("custom");
  const [title, setTitle] = useState("");
  const [totalDays, setTotalDays] = useState(21);
  const [startDateISO, setStartDateISO] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [tasksInput, setTasksInput] = useState("JavaScript, ReactJS, DSA");
  const [formError, setFormError] = useState("");
  const [creating, setCreating] = useState(false);

  const fetchGoalsAndProfile = async () => {
    try {
      const [goalsRes, profileRes] = await Promise.all([
        api.get("/goals"),
        api.get("/auth/getprofile"),
      ]);
      setGoals(goalsRes.data.goals);
      setProfileStats(profileRes.data);
      if (goalsRes.data.goals.length > 0 && !selectedGoalId) {
        setSelectedGoalId(goalsRes.data.goals[0]._id);
      }
    } catch (err) {
      console.error("Failed to load dashboard data:", err);
    }
  };

  useEffect(() => {
    fetchGoalsAndProfile();
  }, []);

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    setFormError("");
    setCreating(true);
    try {
      const taskList = tasksInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await api.post("/goals", {
        title,
        goalType,
        totalDays: goalType === "custom" ? Number(totalDays) : undefined,
        startDate: toDDMMYYYY(startDateISO),
        tasks: taskList,
      });

      const created = res.data.goal;
      setGoals([created, ...goals]);
      setSelectedGoalId(created._id);
      setTitle("");
      fetchGoalsAndProfile();
    } catch (err) {
      setFormError(err.response?.data?.message || "Could not create goal");
    } finally {
      setCreating(false);
    }
  };

  const handleLogout = async () => {
    await api.post("/auth/logout");
    onLogout();
  };

  const activeGoal = goals.find((g) => g._id === selectedGoalId);
  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Sleek Dark Navbar */}
      <header className="sticky top-0 z-30 bg-slate-950 text-white border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center font-black text-slate-950 text-sm">
              TS
            </div>
            <span className="font-bold text-lg tracking-tight">TaskStreak</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowProfile(!showProfile)}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-800 transition cursor-pointer"
            >
              <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold flex items-center justify-center">
                {initials}
              </span>
              <span className="text-xs font-medium text-slate-200 hidden sm:inline">
                {user.name}
              </span>
            </button>

            <button
              onClick={handleLogout}
              className="text-xs font-semibold text-slate-300 hover:text-white px-3 py-1.5 rounded-lg hover:bg-slate-800 transition cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Expandable Profile Drawer */}
      {showProfile && profileStats && (
        <div className="bg-slate-900 text-white border-b border-slate-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap justify-between items-center gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-slate-950 font-black text-lg flex items-center justify-center">
                {initials}
              </div>
              <div>
                <h3 className="font-bold text-base">{profileStats.user.name}</h3>
                <p className="text-xs text-slate-400">{profileStats.user.email}</p>
              </div>
            </div>

            <div className="flex gap-8">
              <div>
                <p className="text-2xl font-extrabold text-emerald-400">
                  {profileStats.stats.totalGoals}
                </p>
                <p className="text-xs text-slate-400">Active Sprints</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-white">
                  {profileStats.stats.completedTasks}
                  <span className="text-sm font-normal text-slate-500">
                    /{profileStats.stats.totaltasks}
                  </span>
                </p>
                <p className="text-xs text-slate-400">Lifetime Tasks Done</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Sidebar (4 cols) */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Create Goal Card */}
          <form
            onSubmit={handleCreateGoal}
            className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4"
          >
            <div>
              <h2 className="font-bold text-base text-slate-900">
                Launch New Goal
              </h2>
              <p className="text-xs text-slate-500">
                Pick a template or build a custom sprint
              </p>
            </div>

            {formError && (
              <p className="text-xs bg-red-50 text-red-600 border border-red-200 p-2.5 rounded-lg">
                {formError}
              </p>
            )}

            {/* Segmented Control */}
            <div className="grid grid-cols-3 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
              {[
                { id: "1-day", label: "1 Day" },
                { id: "1-week", label: "7 Days" },
                { id: "custom", label: "Custom" },
              ].map((tpl) => (
                <button
                  type="button"
                  key={tpl.id}
                  onClick={() => setGoalType(tpl.id)}
                  className={`py-1.5 rounded-lg transition cursor-pointer ${
                    goalType === tpl.id
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {tpl.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Goal Title
              </label>
              <input
                type="text"
                placeholder="e.g., Backend Mastery"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              {goalType === "custom" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Total Days
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="365"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                    value={totalDays}
                    onChange={(e) => setTotalDays(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className={goalType === "custom" ? "" : "col-span-2"}>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                  value={startDateISO}
                  onChange={(e) => setStartDateISO(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Daily Tasks (comma-separated)
              </label>
              <input
                type="text"
                placeholder="JS, ReactJS, DSA"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                value={tasksInput}
                onChange={(e) => setTasksInput(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              disabled={creating}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl font-semibold text-sm shadow-sm transition disabled:opacity-50 cursor-pointer"
            >
              {creating ? "Creating..." : "Start Sprint"}
            </button>
          </form>

          {/* Goals List */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-sm text-slate-900">Your Sprints</h3>
              <span className="text-xs font-semibold text-slate-400">
                {goals.length}
              </span>
            </div>

            {goals.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                No active goals yet. Launch your first sprint above!
              </p>
            ) : (
              <div className="space-y-2">
                {goals.map((g) => {
                  const active = g._id === selectedGoalId;
                  return (
                    <button
                      key={g._id}
                      onClick={() => setSelectedGoalId(g._id)}
                      className={`w-full text-left p-3 rounded-xl border transition cursor-pointer space-y-2 ${
                        active
                          ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                          : "bg-slate-50/70 hover:bg-slate-100 text-slate-800 border-slate-200/70"
                      }`}
                    >
                      <div className="flex justify-between items-center gap-2">
                        <span className="font-semibold text-sm truncate">
                          {g.title}
                        </span>
                        <span
                          className={`text-xs font-bold ${
                            active ? "text-emerald-400" : "text-emerald-600"
                          }`}
                        >
                          {g.overallProgress.percentage}%
                        </span>
                      </div>

                      <div
                        className={`w-full h-1.5 rounded-full overflow-hidden ${
                          active ? "bg-slate-800" : "bg-slate-200"
                        }`}
                      >
                        <div
                          className="bg-emerald-500 h-full rounded-full transition-all"
                          style={{ width: `${g.overallProgress.percentage}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>

        {/* Right Workspace (8 cols) */}
        <section className="lg:col-span-8">
          {activeGoal ? (
            <StreakBoard
              key={activeGoal._id}
              goal={activeGoal}
              onGoalUpdated={(updated) => {
                setGoals(goals.map((g) => (g._id === updated._id ? updated : g)));
                fetchGoalsAndProfile();
              }}
              onGoalDeleted={(deletedId) => {
                const remaining = goals.filter((g) => g._id !== deletedId);
                setGoals(remaining);
                setSelectedGoalId(remaining[0]?._id || null);
                fetchGoalsAndProfile();
              }}
            />
          ) : (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-14 text-center space-y-2">
              <p className="text-base font-bold text-slate-700">
                No Sprint Selected
              </p>
              <p className="text-sm text-slate-400 max-w-sm mx-auto">
                Create a 1-day, 7-day, or custom duration goal on the left to
                open your interactive streak board.
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}