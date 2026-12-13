import jwt from "jsonwebtoken";

export const protect = (req, res, next) => {
  try {
    const { token } = req.cookies;

    if (!token) {
      return res.status(401).json({
        message: "Not authorized, please login",
      });
    }

    const payload = jwt.verify(token, process.env.SECRET_KEY);
    req.userId = payload.userId;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};