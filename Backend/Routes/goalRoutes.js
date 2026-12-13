import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  createGoal,
  getAllGoals,
  getGoalById,
  toggleTaskStatus,
  addTaskToGoal,
  renameTaskInGoal,
  deleteTaskFromGoal,
  updateGoalDuration,
  deleteGoal,
} from "../Controller/goalController.js";

const router = express.Router();

router.use(protect); // Protect all goal routes

router.post("/", createGoal);
router.get("/", getAllGoals);
router.get("/:goalId", getGoalById);
router.delete("/:goalId", deleteGoal);

// Duration update (e.g., 21 days -> 14 days)
router.patch("/:goalId/duration", updateGoalDuration);

// Task management across goal
router.post("/:goalId/tasks", addTaskToGoal);
router.patch("/:goalId/tasks", renameTaskInGoal);
router.delete("/:goalId/tasks", deleteTaskFromGoal);

// Toggle single task completion for a specific day
router.patch("/:goalId/days/:dayNumber/tasks/:taskId/toggle", toggleTaskStatus);

export default router;
