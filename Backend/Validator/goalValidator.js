// const dateRegex = /^(0[1-9]|[12]\d|3[01])-(0[1-9]|1[0-2])-\d{4}$/;

import * as z from "zod";

const dateRegex = /^(0[1-9]|[12]\d|3[01])-(0[1-9]|1[0-2])-\d{4}$/;

export const createGoalSchema = z
  .object({
    title: z
      .string({ required_error: "Goal title is required" })
      .trim()
      .min(2, "Title must be at least 2 characters")
      .max(60, "Title cannot exceed 60 characters"),
    goalType: z.enum(["custom", "1-day", "1-week"]).default("custom"),
    totalDays: z.number().int().min(1).max(365).optional(),
    startDate: z
      .string({ required_error: "Start date is required" })
      .regex(dateRegex, "Start date must be in DD-MM-YYYY format"),
    tasks: z
      .array(z.string().trim().min(1, "Task cannot be empty"))
      .min(1, "Add at least one daily task"),
  })
  .refine(
    (data) => data.goalType !== "custom" || (data.totalDays && data.totalDays >= 1),
    {
      message: "totalDays is required for custom goals",
      path: ["totalDays"],
    }
  );

export const updateDurationSchema = z.object({
  totalDays: z
    .number({ required_error: "totalDays is required" })
    .int()
    .min(1, "Minimum 1 day")
    .max(365, "Maximum 365 days"),
});

export const addTaskSchema = z.object({
  title: z
    .string({ required_error: "Task title is required" })
    .trim()
    .min(1, "Task title cannot be empty"),
  applyFromDay: z.number().int().min(1).optional(), // Optional: add only from a specific day onward
});

export const editTaskSchema = z.object({
  oldTitle: z.string().trim().min(1, "Old task title is required"),
  newTitle: z.string().trim().min(1, "New task title is required"),
  fromDay: z.number().int().min(1).default(1), // Defaults to updating across all days
});
