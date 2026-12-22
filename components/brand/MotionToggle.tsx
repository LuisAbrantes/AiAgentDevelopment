"use client";

import { useEffect, useState } from "react";

/** Liga/desliga animações e a atualização automática (WCAG 2.2.2: pausar, parar ou ocultar). Guardado só no navegador. */
export function MotionToggle() {
  const [off, setOff] = useState(false);
  useEffect(() => setOff(document.documentElement.dataset.motion === "off"), []);
  const toggle = () => {
    const next = !off;
    setOff(next);
    if (next) document.documentElement.dataset.motion = "off";
    else delete document.documentElement.dataset.motion;
    try {
      if (next) localStorage.setItem("mx-motion", "off");
      else localStorage.removeItem("mx-motion");
    } catch {}
  };
  return (
    <button type="button" className="pausa" onClick={toggle} aria-pressed={off}
      aria-label={off ? "Retomar animações e atualização automática" : "Pausar animações e atualização automática"}
      title={off ? "Retomar animações e atualização automática" : "Pausar animações e atualização automática"}>
      <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden fill="currentColor"><path d={off ? "M2 0L12 6L2 12Z" : "M1 0H4.5V12H1ZM7.5 0H11V12H7.5Z"} /></svg>
      <span aria-hidden>{off ? "Retomar" : "Pausar"}</span>
    </button>
  );
}
