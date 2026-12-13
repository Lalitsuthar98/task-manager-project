import express from "express";
import { Signup,login,logout,getProfile} from "../Controller/authController.js";
import {protect} from "../middleware/authMiddleware.js"


const user = express.Router();

user.post("/signup", Signup);
user.post("/login", login);
user.post("/logout", logout);
user.get("/getprofile", protect, getProfile);

export default user;