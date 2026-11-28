import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  Heart,
  MessageCircle,
  Volume2,
  VolumeX,
  Loader2,
  Video as VideoIcon,
  Camera,
  Play,
  AlertCircle,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/useAuth";
import { useResenhaFeed, type ResenhaPost } from "@/hooks/useResenha";
import { ResenhaUpload } from "@/components/ResenhaUpload";
import { ResenhaComments } from "@/components/ResenhaComments";
import { ReportDialog } from "@/components/ReportDialog";
import { OverlayLayer, type Overlay } from "@/components/OverlayEditor";
import { toast } from "sonner";

/** 1200 -> 1,2 mil | 1500000 -> 1,5 mi (igual Instagram). */
function fmtCount(n: number | null | undefined): string {
  const v = Number(n ?? 0);
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(".", ",").replace(",0", "")} mi`;
  if (v >= 10_000) return `${Math.round(v / 1000)} mil`;
  if (v >= 1_000) return `${(v / 1000).toFixed(1).replace(".", ",").replace(",0", "")} mil`;
  return String(v);
}

export const Route = createFileRoute("/resenha")({
  component: ResenhaPage,
  head: () => ({
    meta: [
      { title: "Reels — JemTech Sports" },
      { name: "description", content: "Feed de vídeos curtos da galera do racha. Curta, comente e siga seus craques." },
      { property: "og:title", content: "Reels — JemTech Sports" },
      { property: "og:description", content: "Feed de golaços, dribles e resenhas dos jogadores da sua região." },
    ],
  }),
});

function ResenhaPage() {
  const { user } = useAuth();
  const { posts, loading, reload, toggleLike, reportPost } = useResenhaFeed();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [commentsFor, setCommentsFor] = useState<string | null>(null);
  const [reportFor, setReportFor] = useState<string | null>(null);
  const [muted, setMuted] = useState(true);
  const [activeIdx, setActiveIdx] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>("[data-slide]"));
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting && e.intersectionRatio > 0.6) {
            const idx = Number((e.target as HTMLElement).dataset.idx);
            setActiveIdx(idx);
          }
        });
      },
      { root, threshold: [0, 0.6, 1] },
    );
    items.forEach((it) => obs.observe(it));
    return () => obs.disconnect();
  }, [posts.length]);

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-black text-white">
      {/* Header — estilo IG Reels */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between bg-gradient-to-b from-black/60 to-transparent px-4 pt-3 pb-6">
        <h1 className="pointer-events-auto text-[22px] font-extrabold tracking-tight">
          Reels
        </h1>
        <div className="pointer-events-auto flex items-center gap-4">
          <button
            onClick={() => {
              setMuted((m) => !m);
            }}
            aria-label={muted ? "Ativar som" : "Mudo"}
            className="text-white"
          >
            {muted ? <VolumeX className="h-6 w-6" /> : <Volume2 className="h-6 w-6" />}
          </button>
          <button
            onClick={() => {
              if (!user) {
                toast.error("Faça login pra postar");
                return;
              }
              setUploadOpen(true);
            }}
            className="text-white"
            aria-label="Postar vídeo"
          >
            <Camera className="h-6 w-6" />
          </button>
        </div>
      </header>

      {loading ? (
        <div className="flex h-full items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-white/70" />
        </div>
      ) : posts.length === 0 ? (
        <EmptyFeed
          onPost={() => {
            if (!user) {
              toast.error("Faça login pra postar");
              return;
            }
            setUploadOpen(true);
          }}
          isLogged={!!user}
        />
      ) : (
        <div
          ref={containerRef}
          className="h-full w-full snap-y snap-mandatory overflow-y-scroll scroll-smooth"
        >
          {posts.map((post, idx) => (
            <VideoSlide
              key={post.id}
              post={post}
              idx={idx}
              isActive={idx === activeIdx}
              near={Math.abs(idx - activeIdx) <= 1}
              muted={muted}
              onLike={() => toggleLike(post.id)}
              onComment={() => setCommentsFor(post.id)}
              currentUserId={user?.id}
            />
          ))}
        </div>
      )}

      <ResenhaUpload
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={reload}
      />
      <ResenhaComments postId={commentsFor} onClose={() => setCommentsFor(null)} />
      <ReportDialog
        open={!!reportFor}
        onClose={() => setReportFor(null)}
        onSubmit={async (reason) => {
          if (reportFor) await reportPost(reportFor, reason);
        }}
      />
    </div>
  );
}

function EmptyFeed({ onPost, isLogged }: { onPost: () => void; isLogged: boolean }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white/10">
        <VideoIcon className="h-10 w-10 text-white/70" />
      </div>
      <h2 className="text-xl font-bold">Sem reels ainda</h2>
      <p className="max-w-xs text-sm text-white/70">
        Seja o primeiro a postar um lance da galera. Golaço, drible, frango, tudo vale!
      </p>
      {isLogged ? (
        <button
          onClick={onPost}
          className="mt-2 rounded-full bg-[#22c55e] px-6 py-2.5 font-bold text-black shadow-[0_0_20px_rgba(34,197,94,0.5)]"
        >
          Postar agora
        </button>
      ) : (
        <Link
          to="/login"
          className="mt-2 rounded-full bg-[#22c55e] px-6 py-2.5 font-bold text-black shadow-[0_0_20px_rgba(34,197,94,0.5)]"
        >
          Entrar
        </Link>
      )}
    </div>
  );
}

function VideoSlide({
  post,
  idx,
  isActive,
  near,
  muted,
  onLike,
  onComment,
  currentUserId,
}: {
  post: ResenhaPost;
  idx: number;
  isActive: boolean;
  near: boolean;
  muted: boolean;
  onLike: () => void;
  onComment: () => void;
  currentUserId?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [captionExpanded, setCaptionExpanded] = useState(false);
  const [showHeart, setShowHeart] = useState(false);
  const [failed, setFailed] = useState(false);
  const [buffering, setBuffering] = useState(true);
  const lastTapRef = useRef(0);
  const navigate = useNavigate();
  const isOwn = currentUserId === post.user_id;

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const trimStart = Number(post.trim_start ?? 0);
  const trimEnd = Number(post.trim_end ?? 0);
  const hasTrim = trimEnd > trimStart + 0.1;
  const hasMusic = !!post.music_url;

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isActive) {
      v.currentTime = trimStart;
      setPaused(false);
      v.play().catch(() => {});
      if (hasMusic && !audioRef.current) {
        const a = new Audio(post.music_url!);
        a.loop = true;
        a.currentTime = Number(post.music_start ?? 0);
        a.volume = 0.85;
        audioRef.current = a;
      }
      if (hasMusic) {
        audioRef.current!.muted = muted;
        audioRef.current!.play().catch(() => {});
      }
    } else {
      v.pause();
      audioRef.current?.pause();
    }
    return () => {
      audioRef.current?.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, muted]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onTime = () => {
      if (hasTrim && v.currentTime >= trimEnd) {
        v.currentTime = trimStart;
      }
      const dur = hasTrim ? trimEnd - trimStart : v.duration;
      const cur = hasTrim ? v.currentTime - trimStart : v.currentTime;
      if (dur) setProgress((cur / dur) * 100);
    };
    v.addEventListener("timeupdate", onTime);
    return () => v.removeEventListener("timeupdate", onTime);
  }, [hasTrim, trimStart, trimEnd]);

  const goToProfile = () => {
    navigate({ to: "/atleta/$userId", params: { userId: post.user_id } });
  };

  const handleTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      // double tap -> like
      if (!post.liked_by_me) onLike();
      setShowHeart(true);
      setTimeout(() => setShowHeart(false), 700);
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
      setTimeout(() => {
        if (Date.now() - lastTapRef.current >= 280 && lastTapRef.current !== 0) {
          const v = videoRef.current;
          if (!v) return;
          if (v.paused) {
            v.play();
            setPaused(false);
          } else {
            v.pause();
            setPaused(true);
          }
        }
      }, 290);
    }
  };

  const username = (post.author?.display_name ?? "jogador").replace(/\s+/g, "").toLowerCase();

  return (
    <section
      data-slide
      data-idx={idx}
      className="relative h-[100dvh] w-full snap-start"
      onClick={handleTap}
    >
      {post.thumb_url && (failed || buffering) && (
        <img src={post.thumb_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
      <video
        ref={videoRef}
        src={near && !failed ? post.video_url : undefined}
        poster={post.thumb_url ?? undefined}
        muted={hasMusic ? true : muted}
        loop
        playsInline
        preload={isActive ? "auto" : "metadata"}
        onError={() => {
          setFailed(true);
          setBuffering(false);
        }}
        onWaiting={() => setBuffering(true)}
        onPlaying={() => setBuffering(false)}
        onCanPlay={() => setBuffering(false)}
        className="h-full w-full object-cover"
      />

      {buffering && !failed && isActive && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <Loader2 className="h-10 w-10 animate-spin text-white/80" />
        </div>
      )}

      {failed && (
        <div className="absolute inset-0 z-[5] flex flex-col items-center justify-center gap-3 bg-black/80 px-8 text-center">
          <AlertCircle className="h-12 w-12 text-white/70" />
          <p className="text-base font-bold">Vídeo indisponível</p>
          <p className="max-w-xs text-xs text-white/60">
            {isOwn
              ? "Esse vídeo não foi encontrado. Posta ele de novo pela câmera lá em cima."
              : "Esse vídeo não está mais disponível. Role pra ver o próximo."}
          </p>
        </div>
      )}

      <OverlayLayer overlays={(Array.isArray(post.overlays) ? post.overlays : []) as Overlay[]} />

      {/* Pause indicator central */}
      {paused && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="rounded-full bg-black/40 p-5 backdrop-blur">
            <Play className="h-10 w-10 fill-white text-white" />
          </div>
        </div>
      )}

      {/* Double-tap heart burst */}
      {showHeart && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <Heart className="h-32 w-32 animate-scale-in fill-red-500 text-red-500 drop-shadow-[0_0_20px_rgba(255,0,0,0.6)]" />
        </div>
      )}

      {/* gradient bottom */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

      {/* autor + legenda */}
      <div className="absolute inset-x-0 bottom-24 z-10 flex flex-col gap-2 px-4 pb-2 pr-20">
        <button
          onClick={(e) => {
            e.stopPropagation();
            goToProfile();
          }}
          className="flex items-center gap-2 self-start"
        >
          <Avatar className="h-9 w-9 ring-1 ring-white/60">
            <AvatarImage src={post.author?.avatar_url ?? undefined} />
            <AvatarFallback className="bg-[#22c55e] text-sm text-black">
              {(post.author?.display_name ?? "?").charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <span className="text-sm font-semibold drop-shadow">{username}</span>
        </button>

        {post.caption && (
          <div onClick={(e) => e.stopPropagation()}>
            <p className={`text-sm text-white/95 drop-shadow ${captionExpanded ? "" : "line-clamp-2"}`}>
              {post.caption}
            </p>
            {post.caption.length > 80 && (
              <button onClick={() => setCaptionExpanded((v) => !v)} className="text-xs text-white/60">
                {captionExpanded ? "menos" : "mais"}
              </button>
            )}
          </div>
        )}
      </div>

      {/* curtir + comentar */}
      <div className="absolute bottom-28 right-3 z-10 flex flex-col items-center gap-6">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onLike();
          }}
          className="flex flex-col items-center"
          aria-label="Curtir"
        >
          <Heart
            className={`h-8 w-8 transition-transform ${
              post.liked_by_me
                ? "scale-110 fill-red-500 text-red-500"
                : "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]"
            }`}
          />
          <span className="mt-0.5 text-xs font-semibold drop-shadow">{fmtCount(post.likes_count)}</span>
        </button>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onComment();
          }}
          className="flex flex-col items-center"
          aria-label="Comentar"
        >
          <MessageCircle className="h-8 w-8 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]" />
          <span className="mt-0.5 text-xs font-semibold drop-shadow">{fmtCount(post.comments_count)}</span>
        </button>
      </div>

      {/* progress bar */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[68px] z-10 h-0.5 bg-white/15">
        <div
          className="h-full bg-white/90 transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>
    </section>
  );
}
