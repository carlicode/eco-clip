import type { Talk } from "@/lib/demo";
import ClipPlayer from "./ClipPlayer";

/** Clip vertical: el MP4 renderizado si existe; si no, la vista previa interactiva. */
export default function ClipVideo({ talk, clipId }: { talk: Talk; clipId: string }) {
  const clip = talk.clips.find((c) => c.id === clipId);
  if (!clip?.file) return <ClipPlayer talk={talk} clipId={clipId} />;
  return (
    <div className="player">
      <video className="vertical-mp4" src={`${clip.file}#t=1`} controls playsInline preload="metadata" aria-label={`Clip vertical: ${clip.title}`} />
      <div className="controls">
        <a href={clip.file} download className="download">
          Descargar MP4 9:16
        </a>
        <span className="time">{(clip.end - clip.start).toFixed(0)} s</span>
      </div>
    </div>
  );
}
