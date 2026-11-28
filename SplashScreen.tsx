import { useEffect, useRef, useState } from "react";
import { VolumeX } from "lucide-react";

const SEEN_KEY = "jt-splash-seen";
const MAX_MS = 6500;

/** Abertura com a logo 3D animada (vídeo + som). Uma vez por sessão; toque pra pular. */
export function SplashScreen() {
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const [needSound, setNeedSound] = useState(false);
  const [src, setSrc] = useState<string | null>(null);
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
    let objUrl: string | null = null;
    let cancelled = false;
    const timer = setTimeout(close, MAX_MS);
    // baixa o vídeo inteiro (500 KB) e toca de blob: evita falha de streaming/range
    fetch("/splash.mp4")
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error("splash"))))
      .then((b) => {
        if (cancelled) return;
        objUrl = URL.createObjectURL(b);
        setSrc(objUrl);
      })
      .catch(() => close());
    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !src) return;
    v.muted = false;
    v.play().catch(() => {
      // som automático bloqueado: toca sem som e oferece ativar
      v.muted = true;
      setNeedSound(true);
      v.play().catch(() => close());
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  const enableSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    const v = videoRef.current;
    if (!v) return;
    v.muted = false;
    v.currentTime = 0;
    v.play().catch(() => {});
    setNeedSound(false);
  };

  if (!visible) return null;

  return (
    <div
      onClick={close}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#050806] transition-opacity duration-300"
      style={{ opacity: leaving ? 0 : 1 }}
    >
      <video
        ref={videoRef}
        src={src ?? undefined}
        poster="/splash-poster.jpg"
        playsInline
        onEnded={close}
        onError={close}
        className="h-full w-full object-cover"
      />
      {needSound && (
        <button
          onClick={enableSound}
          className="absolute left-1/2 top-10 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-xs font-semibold text-white backdrop-blur"
        >
          <VolumeX className="h-4 w-4" /> Toque para ativar o som
        </button>
      )}
    </div>
  );
}
