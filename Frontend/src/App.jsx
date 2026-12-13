import { useEffect, useState } from "react";
import api from "./axois";
import AuthPage from "./Pages/AuthPage";
import Dashboard from "./Pages/Dashboard";

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/auth/getprofile")
      .then((res) => setUser(res.data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-10 text-center">Loading...</div>;

  return user ? (
    <Dashboard user={user} onLogout={() => setUser(null)} />
  ) : (
    <AuthPage onAuthSuccess={(u) => setUser(u)} />
  );
}