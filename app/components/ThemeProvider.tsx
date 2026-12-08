"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const stored = window.localStorage.getItem("orpath-theme");
    const enabled = stored === "dark";
    setDark(enabled);
    document.documentElement.classList.toggle("dark", enabled);
    document.body.classList.toggle("dark", enabled);
    const sync = (event: Event) => {
      const mode = (event as CustomEvent<"dark" | "light">).detail;
      const next = mode === "dark";
      setDark(next);
      document.documentElement.classList.toggle("dark", next);
      document.body.classList.toggle("dark", next);
    };
    window.addEventListener("orpath-theme-change", sync);
    return () => window.removeEventListener("orpath-theme-change", sync);
  }, []);
  const toggle = () => {
    const next = !dark;
    window.localStorage.setItem("orpath-theme", next ? "dark" : "light");
    document.documentElement.classList.toggle("dark", next);
    document.body.classList.toggle("dark", next);
    setDark(next);
    window.dispatchEvent(new CustomEvent("orpath-theme-change", { detail: next ? "dark" : "light" }));
  };
  return <>{children}{pathname !== "/" && <button type="button" className="theme-global-toggle" onClick={toggle} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Light mode" : "Dark mode"}>{dark ? <Sun size={19}/> : <Moon size={19}/>}</button>}</>;
}
