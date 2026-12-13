import axios from "axios";

const api = axios.create({
  baseURL: `http://localhost:${import.meta.env.VITE_SERVER_PORT}/api`,
  withCredentials: true, // Sends httpOnly JWT cookie automatically
});

export default api;

