"use client";

import { useSyncExternalStore } from "react";

const Q = "(prefers-reduced-motion: reduce)";

function assinar(f: () => void) {
  const mq = matchMedia(Q);
  const mo = new MutationObserver(f);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
  mq.addEventListener("change", f);
  return () => { mo.disconnect(); mq.removeEventListener("change", f); };
}

/** Verdadeiro quando a pessoa pausou as animações no site ou pediu menos movimento no sistema. */
export const useSemMovimento = () =>
  useSyncExternalStore(assinar, () => document.documentElement.dataset.motion === "off" || matchMedia(Q).matches, () => false);
