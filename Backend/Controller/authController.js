import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../model/User.js";
import Goal from "../model/Goals.js";
 import { SignupSchema, loginSchema } from "../Validator/authValidator.js";


const isProd = process.env.NODE_ENV === "production";

function createtoken(userId) {
  if (!process.env.SECRET_KEY) {
    throw new Error("Jwt secret key is missing");
  }

  const token = jwt.sign({ userId }, process.env.SECRET_KEY, {
    expiresIn: "7d",
  });

  return token;
}

export const Signup = async (req, res) => {
  try {
    const result = SignupSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        message: result.error.issues[0].message,
      });
    }

    const { name, email, password } = result.data;

    const existinguser = await User.findOne({ email });
    if (existinguser) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const hashpassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashpassword,
    });

    return res.status(201).json({
      message: "Signup successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
};

export const login = async (req, res) => {
  try {
    const result = loginSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        message: result.error.issues[0].message,
      });
    }

    const { email, password } = result.data;

    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return res.status(401).json({
        message: "Invalid email and password",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email and password" });
    }

    
    const token = createtoken(user._id);


    res.cookie("token", token, {
      httpOnly: true,
      secure: true,
      sameSite: isProd ? "none" : "lax",
      maxAge: 24 * 60 * 60 * 1000 * 7,
    });

    return res.status(200).json({
      message: "Login successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
};

export const logout = (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
  });

  return res.status(200).json({
    message: "Logout Successfully",
  });
};

export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const goals = await Goal.find({ userId: req.userId });

    let totaltasks = 0;
    let completedTasks = 0;

    goals.forEach((goal) => {
      goal.days.forEach((day) => {
        totaltasks += day.tasks.length;
        completedTasks += day.tasks.filter((t) => t.isDone).length;
      });
    });

    return res.status(200).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        joinedAt: user.createdAt,
      },
      stats: {
        totalGoals: goals.length,
        totaltasks,
        completedTasks,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
};