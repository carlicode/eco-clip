import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ClipPlayer from "@/components/ClipPlayer";
import { getTalk, TALKS } from "@/lib/demo";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const talk = getTalk((await params).slug);
  return talk ? { title: `${talk.title} · ${talk.event}`, description: talk.clips[0]?.hook } : {};
}

export function generateStaticParams() {
  return TALKS.map((t) => ({ slug: t.slug }));
}

export default async function MiniSite({ params }: Props) {
  const talk = getTalk((await params).slug);
  if (!talk) notFound();
  const { colors, fonts, radius } = talk.brand;

  return (
    <div className="minisite" style={{ background: colors.bg, color: colors.fg, fontFamily: fonts.body, borderRadius: radius }}>
      <p style={{ color: colors.muted }}>{talk.event}</p>
      <h1 style={{ fontFamily: fonts.heading }}>{talk.title}</h1>
      <p>{talk.speaker}</p>

      <h2 style={{ fontFamily: fonts.heading }}>Clips</h2>
      <div className="grid3">
        {talk.clips.map((c) => (
          <div key={c.id}>
            <ClipPlayer talk={talk} clipId={c.id} />
            <p>{c.title}</p>
          </div>
        ))}
      </div>

      <h2 style={{ fontFamily: fonts.heading }}>Carrusel</h2>
      <div className="carousel">
        {talk.carousel.map((text, i) => (
          <div key={i} className="carousel-card" style={{ borderColor: colors.accent, borderRadius: radius - 4 }}>
            <span style={{ color: colors.accent }}>{i + 1}/{talk.carousel.length}</span>
            <p style={{ fontFamily: fonts.heading }}>{text}</p>
          </div>
        ))}
      </div>

      <h2 style={{ fontFamily: fonts.heading }}>Marca extraída de las slides</h2>
      <div className="swatches">
        {Object.entries(colors).map(([k, v]) => (
          <div key={k}>
            <span style={{ background: v, borderColor: colors.muted }} />
            <code>{k} {v}</code>
          </div>
        ))}
      </div>
    </div>
  );
}
