"use client";

import { Gamepad2, Gift, ShoppingCart, User } from "lucide-react";
import type { Screen } from "@/components/screens/types";

type NavDockProps = {
  screen: Screen;
  setScreen: (screen: Screen) => void;
  playClick: () => void;
};

export function NavDock({ screen, setScreen, playClick }: NavDockProps) {
  return (
    <>
    <aside className="hidden md:flex fixed left-4 top-1/2 -translate-y-1/2 z-40 w-20 rounded-3xl glass-panel p-3 flex-col gap-3 border border-cyan-300/20">
      <button onClick={() => { playClick(); setScreen("Menu"); }} className={`p-3 rounded-xl transition ${screen === "Menu" ? "bg-[var(--primary)]/25" : "bg-white/5 hover:bg-white/15"}`}><Gamepad2 className="mx-auto" size={20} /></button>
      <button onClick={() => { playClick(); setScreen("Rewards"); }} className={`p-3 rounded-xl transition ${screen === "Rewards" ? "bg-[var(--primary)]/25" : "bg-white/5 hover:bg-white/15"}`}><Gift className="mx-auto" size={20} /></button>
      <button onClick={() => { playClick(); setScreen("Store"); }} className={`p-3 rounded-xl transition ${screen === "Store" ? "bg-[var(--primary)]/25" : "bg-white/5 hover:bg-white/15"}`}><ShoppingCart className="mx-auto" size={20} /></button>
      <button onClick={() => { playClick(); setScreen("Profile"); }} className={`p-3 rounded-xl transition ${screen === "Profile" ? "bg-[var(--primary)]/25" : "bg-white/5 hover:bg-white/15"}`}><User className="mx-auto" size={20} /></button>
    </aside>
    <nav className="md:hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-40 glass-panel rounded-2xl px-2 py-2 flex items-center gap-2 border border-cyan-300/20">
      <button onClick={() => { playClick(); setScreen("Menu"); }} className={`p-2 rounded-lg ${screen === "Menu" ? "bg-[var(--primary)]/25" : "bg-white/5"}`}><Gamepad2 size={18} /></button>
      <button onClick={() => { playClick(); setScreen("Rewards"); }} className={`p-2 rounded-lg ${screen === "Rewards" ? "bg-[var(--primary)]/25" : "bg-white/5"}`}><Gift size={18} /></button>
      <button onClick={() => { playClick(); setScreen("Store"); }} className={`p-2 rounded-lg ${screen === "Store" ? "bg-[var(--primary)]/25" : "bg-white/5"}`}><ShoppingCart size={18} /></button>
      <button onClick={() => { playClick(); setScreen("Profile"); }} className={`p-2 rounded-lg ${screen === "Profile" ? "bg-[var(--primary)]/25" : "bg-white/5"}`}><User size={18} /></button>
    </nav>
    </>
  );
}
