import Goal from "../model/Goals.js";
import {
  createGoalSchema,
  updateDurationSchema,
  addTaskSchema,
  editTaskSchema,
} from "../Validator/goalValidator.js";
import {
  addDaysToDateString,
  formatGoalWithProgress,
} from "../utils/goalHelpers.js";

// @route   POST /api/goals
// Create a goal (custom, 1-day template, or 1-week template)
export const createGoal = async (req, res) => {
  try {
    const result = createGoalSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ message: result.error.issues[0].message });
    }

    const { title, goalType, startDate, tasks } = result.data;

    // Resolve totalDays based on ready-made template or custom input
    let resolvedDays = result.data.totalDays;
    if (goalType === "1-day") resolvedDays = 1;
    if (goalType === "1-week") resolvedDays = 7;

    const daysArray = [];
    for (let i = 0; i < resolvedDays; i++) {
      daysArray.push({
        dayNumber: i + 1,
        date: addDaysToDateString(startDate, i),
        tasks: tasks.map((taskTitle) => ({
          title: taskTitle,
          isDone: false,
        })),
      });
    }

    const goal = await Goal.create({
      userId: req.userId,
      title,
      goalType,
      totalDays: resolvedDays,
      startDate,
      defaultTasks: tasks,
      days: daysArray,
    });

    return res.status(201).json({
      message: "Goal created successfully",
      goal: formatGoalWithProgress(goal),
    });
  } catch (error) {
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @route   GET /api/goals
// Get all goals for logged-in user (uses { userId: 1, createdAt: -1 } index)
export const getAllGoals = async (req, res) => {
  try {
    const goals = await Goal.find({ userId: req.userId }).sort({ createdAt: -1 });
    const formatted = goals.map(formatGoalWithProgress);

    return res.status(200).json({ goals: formatted });
  } catch (error) {
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @route   GET /api/goals/:goalId
// Get single goal with full streak board & dual progress
export const getGoalById = async (req, res) => {
  try {
    const goal = await Goal.findOne({ _id: req.params.goalId, userId: req.userId });
    if (!goal) {
      return res.status(404).json({ message: "Goal not found" });
    }

    return res.status(200).json({ goal: formatGoalWithProgress(goal) });
  } catch (error) {
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @route   PATCH /api/goals/:goalId/days/:dayNumber/tasks/:taskId/toggle
// Toggle a task's isDone status on a specific day
export const toggleTaskStatus = async (req, res) => {
  try {
    const { goalId, dayNumber, taskId } = req.params;

    const goal = await Goal.findOne({ _id: goalId, userId: req.userId });
    if (!goal) {
      return res.status(404).json({ message: "Goal not found" });
    }

    const day = goal.days.find((d) => d.dayNumber === Number(dayNumber));
    if (!day) {
      return res.status(404).json({ message: "Day not found" });
    }

    const task = day.tasks.id(taskId);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    task.isDone = !task.isDone;
    await goal.save();

    return res.status(200).json({
      message: "Task updated",
      goal: formatGoalWithProgress(goal),
    });
  } catch (error) {
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @route   POST /api/goals/:goalId/tasks
// Add a new task to the goal (across all days or from `applyFromDay` onward)
export const addTaskToGoal = async (req, res) => {
  try {
    const result = addTaskSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ message: result.error.issues[0].message });
    }

    const { title, applyFromDay = 1 } = result.data;
    const goal = await Goal.findOne({ _id: req.params.goalId, userId: req.userId });
    if (!goal) {
      return res.status(404).json({ message: "Goal not found" });
    }

    if (!goal.defaultTasks.includes(title)) {
      goal.defaultTasks.push(title);
    }

    goal.days.forEach((day) => {
      if (day.dayNumber >= applyFromDay) {
        day.tasks.push({ title, isDone: false });
      }
    });

    await goal.save();

    return res.status(200).json({
      message: "New task added to goal",
      goal: formatGoalWithProgress(goal),
    });
  } catch (error) {
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @route   PATCH /api/goals/:goalId/tasks
// Rename an existing task across days (from `fromDay` onward)
export const renameTaskInGoal = async (req, res) => {
  try {
    const result = editTaskSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ message: result.error.issues[0].message });
    }

    const { oldTitle, newTitle, fromDay } = result.data;
    const goal = await Goal.findOne({ _id: req.params.goalId, userId: req.userId });
    if (!goal) {
      return res.status(404).json({ message: "Goal not found" });
    }

    goal.defaultTasks = goal.defaultTasks.map((t) =>
      t === oldTitle ? newTitle : t
    );

    goal.days.forEach((day) => {
      if (day.dayNumber >= fromDay) {
        day.tasks.forEach((task) => {
          if (task.title === oldTitle) {
            task.title = newTitle;
          }
        });
      }
    });

    await goal.save();

    return res.status(200).json({
      message: "Task renamed",
      goal: formatGoalWithProgress(goal),
    });
  } catch (error) {
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @route   DELETE /api/goals/:goalId/tasks
// Delete an old task across days (optionally only from `fromDay` onward to preserve past history)
export const deleteTaskFromGoal = async (req, res) => {
  try {
    const { title, fromDay = 1 } = req.body;
    if (!title) {
      return res.status(400).json({ message: "Task title is required" });
    }

    const goal = await Goal.findOne({ _id: req.params.goalId, userId: req.userId });
    if (!goal) {
      return res.status(404).json({ message: "Goal not found" });
    }

    goal.defaultTasks = goal.defaultTasks.filter((t) => t !== title);

    goal.days.forEach((day) => {
      if (day.dayNumber >= Number(fromDay)) {
        day.tasks = day.tasks.filter((task) => task.title !== title);
      }
    });

    await goal.save();

    return res.status(200).json({
      message: "Task removed from goal",
      goal: formatGoalWithProgress(goal),
    });
  } catch (error) {
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @route   PATCH /api/goals/:goalId/duration
// Change goal days dynamically (e.g., 21 days -> 14 days, or 14 days -> 21 days)
export const updateGoalDuration = async (req, res) => {
  try {
    const result = updateDurationSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ message: result.error.issues[0].message });
    }

    const { totalDays: newTotalDays } = result.data;
    const goal = await Goal.findOne({ _id: req.params.goalId, userId: req.userId });
    if (!goal) {
      return res.status(404).json({ message: "Goal not found" });
    }

    const currentDays = goal.days.length;

    if (newTotalDays < currentDays) {
      // Shorten goal (e.g., 21 days -> 14 days)
      goal.days = goal.days.slice(0, newTotalDays);
    } else if (newTotalDays > currentDays) {
      // Extend goal (e.g., 14 days -> 21 days)
      for (let i = currentDays; i < newTotalDays; i++) {
        goal.days.push({
          dayNumber: i + 1,
          date: addDaysToDateString(goal.startDate, i),
          tasks: goal.defaultTasks.map((taskTitle) => ({
            title: taskTitle,
            isDone: false,
          })),
        });
      }
    }

    goal.totalDays = newTotalDays;
    goal.goalType = "custom";
    await goal.save();

    return res.status(200).json({
      message: `Goal duration updated to ${newTotalDays} days`,
      goal: formatGoalWithProgress(goal),
    });
  } catch (error) {
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @route   DELETE /api/goals/:goalId
// Delete entire goal
export const deleteGoal = async (req, res) => {
  try {
    const deleted = await Goal.findOneAndDelete({
      _id: req.params.goalId,
      userId: req.userId,
    });

    if (!deleted) {
      return res.status(404).json({ message: "Goal not found" });
    }

    return res.status(200).json({ message: "Goal deleted successfully" });
  } catch (error) {
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

