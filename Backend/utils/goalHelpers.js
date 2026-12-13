

export function addDaysToDateString(startDateStr, offsetDays) {
  const [day, month, year] = startDateStr.split("-").map(Number);
  const dateObj = new Date(Date.UTC(year, month - 1, day + offsetDays));

  const dd = String(dateObj.getUTCDate()).padStart(2, "0");
  const mm = String(dateObj.getUTCMonth() + 1).padStart(2, "0");
  const yyyy = dateObj.getUTCFullYear();

  return `${dd}-${mm}-${yyyy}`;
}

export function getTodayISTString() {
  const nowIST = new Date(
    new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" })
  );
  const dd = String(nowIST.getDate()).padStart(2, "0");
  const mm = String(nowIST.getMonth() + 1).padStart(2, "0");
  const yyyy = nowIST.getFullYear();

  return `${dd}-${mm}-${yyyy}`;
}

export function getBlockColorLevel(completed, total) {
  if (total === 0 || completed === 0) return 0; // Gray (#ebedf0)
  const percentage = (completed / total) * 100;
  if (percentage < 40) return 1; // Light green (#9be9a8)
  if (percentage < 80) return 2; // Medium green (#40c463) - e.g., 2/3 = 66.6%
  return 3; // Dark green (#216e39)
}

// Attaches Track 1 (daily block stats) and Track 2 (overall goal %) to a goal document
export function formatGoalWithProgress(goalDoc) {
  const goal = goalDoc.toObject ? goalDoc.toObject() : goalDoc;

  let totalGoalTasks = 0;
  let totalGoalCompleted = 0;

  const formattedDays = goal.days.map((day) => {
    const totalTasks = day.tasks.length;
    const completedTasks = day.tasks.filter((t) => t.isDone).length;
    const dailyPercentage =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    totalGoalTasks += totalTasks;
    totalGoalCompleted += completedTasks;

    return {
      ...day,
      stats: {
        completedTasks,
        totalTasks,
        dailyPercentage,
        colorLevel: getBlockColorLevel(completedTasks, totalTasks),
      },
    };
  });

  const overallPercentage =
    totalGoalTasks > 0
      ? Math.round((totalGoalCompleted / totalGoalTasks) * 100)
      : 0;

  return {
    ...goal,
    days: formattedDays,
    overallProgress: {
      completedTasks: totalGoalCompleted,
      totalTasks: totalGoalTasks,
      percentage: overallPercentage,
    },
  };
}
