import "dotenv/config";
import cookieParser from "cookie-parser"
import express from "express"
import dbconnection from "./config/databaseconnection.js";
import cors from "cors"
import user from  "./Routes/authRoutes.js"
import router from "./Routes/goalRoutes.js";
import { startDailyReminderJob } from "./jobs/dailyReminder.js";

const app = express()
app.set("trust proxy", 1);

app.use(cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials:true
}))

app.use(cookieParser());
app.use(express.json());

app.use("/api/auth", user);
app.use("/api/goals",router);

const serverstart = async()=>{
    try {
      await  dbconnection();
      startDailyReminderJob();
        app.listen(process.env.SERVER_PORT,()=>{
            console.log(`server is listening on port ${process.env.SERVER_PORT}`);
        })
    } catch (error) {
        console.log(error);
    }
}

serverstart();

