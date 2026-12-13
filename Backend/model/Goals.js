import mongoose from "mongoose";

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  isDone: {
    type: Boolean,
    default: false,
  },
});

const daySchema = new mongoose.Schema({
  dayNumber: {
    type: Number,
    required: true,
  },
  date: {
    type: String, // "YYYY-MM-DD"
    required: true,
  },
  tasks: [taskSchema],
});

const GoalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: [true, "Goal title is required"],
      trim: true,
    },
    goalType: {
      type: String,
      enum: ["custom", "1-day", "1-week"],
      default: "custom",
    },
    totalDays: {
      type: Number,
      required: true,
      min: 1,
      max: 365,
    },
    startDate: {
      type: String, // "YYYY-MM-DD"
      required: true,
    },
    defaultTasks: {
      type: [String],
      default: [],
    },
    days: [daySchema],
  },
  {
    timestamps: true,
  }
);

    GoalSchema.index({
        userId:1,
        createdAt: -1
    });

const Goal = mongoose.model("Goal", GoalSchema);

export default Goal;