import { useEffect, useState } from "react";

const SEEN_KEY = "jt-splash-seen";

/** Tela de abertura com a logo animada. Aparece uma vez por sessão do app. */
export function SplashScreen() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === "1";
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* sem storage: mostra mesmo assim */
    }
    if (seen) {
      setVisible(false);
      return;
    }
    const t = setTimeout(() => setVisible(false), 2400);
    return () => clearTimeout(t);
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="splash-root fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#0a0f0d]"
      style={{
        backgroundImage:
          "radial-gradient(circle at 50% 42%, color-mix(in oklab, var(--neon) 14%, transparent), transparent 55%)",
      }}
    >
      <div className="splash-logo flex h-28 w-28 items-center justify-center rounded-[28px] bg-neon">
        <span className="text-5xl font-black tracking-tight text-black">JT</span>
      </div>
      <h1 className="splash-text mt-6 text-3xl font-black tracking-tight text-white">
        <span className="text-neon">JemTech</span> Sports
      </h1>
      <p className="splash-text mt-1 text-xs font-semibold uppercase tracking-[0.3em] text-white/50">
        Seu racha organizado
      </p>
      <div className="mt-10 h-1 w-40 overflow-hidden rounded-full bg-white/10">
        <div className="splash-bar h-full w-full rounded-full bg-neon" />
      </div>
    </div>
  );
}
