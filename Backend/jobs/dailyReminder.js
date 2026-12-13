import cron from "node-cron";
import Goal from "../model/Goals.js";
import { getTodayISTString } from "../utils/goalHelpers.js";
import { sendLowProgressEmail } from "../utils/mailer.js";

export async function checkAndSendDailyReminders() {
  try {
    const todayStr = getTodayISTString(); // e.g., "12-12-2026"

    // Find only goals that contain today's date in their days array, and populate user's name & email
    const activeGoals = await Goal.find({ "days.date": todayStr }).populate(
      "userId",
      "name email"
    );

    for (const goal of activeGoals) {
      if (!goal.userId || !goal.userId.email) continue;

      const todayObj = goal.days.find((d) => d.date === todayStr);
      if (!todayObj || todayObj.tasks.length === 0) continue;

      const totalTasks = todayObj.tasks.length;
      const completedTasks = todayObj.tasks.filter((t) => t.isDone).length;
      const percentage = Math.round((completedTasks / totalTasks) * 100);

      // Send email only if today's target completed is strictly less than 50%
      if (percentage < 50) {
        await sendLowProgressEmail({
          toEmail: goal.userId.email,
          userName: goal.userId.name,
          goalTitle: goal.title,
          dayNumber: todayObj.dayNumber,
          completedCount: completedTasks,
          totalCount: totalTasks,
          percentage,
        });
      }
    }
  } catch (error) {
    console.error("Daily reminder job failed:", error.message);
  }
}

// Schedule to run every day at 9:00 PM IST ("0 21 * * *")
export function startDailyReminderJob() {
  cron.schedule(
    "0 21 * * *",
    async () => {
      console.log("Running 9:00 PM IST daily goal progress check...");
      await checkAndSendDailyReminders();
    },
    {
      timezone: "Asia/Kolkata",
    }
  );
}