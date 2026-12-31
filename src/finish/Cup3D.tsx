import { useLayoutEffect, useRef, useState } from "react";
import { FinishedCup } from "../ui/FinishedCup";
import { CupScene, readPalette } from "./scene";
import styles from "./Cup3D.module.css";

export function Cup3D() {
  const stage = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [dark, setDark] = useState(() => window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false);
  const changedTheme = useRef(false);

  useLayoutEffect(() => {
    if (!stage.current || failed) return;
    // Each effect owns its canvas. A lost context cannot be reused on a
    // theme change or when Strict Mode replays this effect.
    const canvas = document.createElement("canvas");
    canvas.className = styles.canvas;
    stage.current.append(canvas);
    const query = window.matchMedia?.("(prefers-color-scheme: dark)");
    const onTheme = () => {
      changedTheme.current = true;
      setDark(Boolean(query?.matches));
    };
    const onLost = () => setFailed(true);
    let scene: CupScene | undefined;
    let observer: ResizeObserver | undefined;
    const resize = () => scene?.setSize(canvas.clientWidth, canvas.clientHeight);
    const onVisibility = () => document.hidden ? scene?.pause() : scene?.resume();
    canvas.addEventListener("webglcontextlost", onLost);
    try {
      scene = new CupScene(canvas, readPalette());
      resize();
      observer = new ResizeObserver(resize);
      observer.observe(canvas);
      document.addEventListener("visibilitychange", onVisibility);
      query?.addEventListener("change", onTheme);
      if (!changedTheme.current) canvas.classList.add(styles.reveal);
      scene.play(changedTheme.current);
      if (document.hidden) scene.pause();
    } catch {
      setFailed(true);
    }
    return () => {
      observer?.disconnect();
      query?.removeEventListener("change", onTheme);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onLost);
      scene?.dispose();
      scene = undefined;
      const gl = canvas.getContext("webgl2");
      if (gl && !gl.isContextLost()) gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, [dark, failed]);

  return failed ? <FinishedCup settled /> : <div ref={stage} className={styles.stage} aria-hidden="true" />;
}
