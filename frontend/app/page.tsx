"use client";

import LoginScreen from "@/components/LoginScreen";
import Workspace from "@/components/Workspace";
import { LumenMark } from "@/components/icons";
import { useAuth } from "@/lib/AuthProvider";

export default function Home() {
  const { user, loading, signOut } = useAuth();
  if (loading) return <div className="boot" aria-live="polite"><LumenMark size={28} /><span>Opening Lumen…</span></div>;
  if (!user) return <LoginScreen />;
  return <Workspace key={user.id} userEmail={user.email ?? null} onSignOut={signOut} />;
}
