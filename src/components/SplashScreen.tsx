import { useEffect, useRef, useState } from "react";

const SEEN_KEY = "jt-splash-seen";
const MAX_MS = 5200;

/** Abertura com a logo 3D animada (vídeo). Aparece uma vez por sessão; toque pra pular. */
export function SplashScreen() {
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const close = () => {
    setLeaving(true);
    setTimeout(() => setVisible(false), 250);
  };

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
    const v = videoRef.current;
    if (v) {
      v.muted = false;
      v.play().catch(() => {
        // navegador bloqueou som automático: toca sem som
        v.muted = true;
        v.play().catch(() => close());
      });
    }
    const t = setTimeout(close, MAX_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!visible) return null;

  return (
    <div
      onClick={close}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#050806] transition-opacity duration-300"
      style={{ opacity: leaving ? 0 : 1 }}
    >
      <video
        ref={videoRef}
        src="/splash.mp4"
        poster="/splash-poster.jpg"
        playsInline
        preload="auto"
        onEnded={close}
        onError={close}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
