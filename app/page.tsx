import Link from "next/link";
import ClipPlayer from "@/components/ClipPlayer";
import { DEMO_TALK } from "@/lib/demo";

export default function Home() {
  const talk = DEMO_TALK;
  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">Para quien dio una charla y no tiene tiempo</p>
          <h1>Tu charla sigue sonando en redes.</h1>
          <p className="lead">
            Una speaker dio una charla de 30 minutos en un meetup. Tiene el PDF, el audio del celular y cero
            tiempo. Sube esos dos archivos y en un paso recibe clips verticales con subtítulos, un carrusel y
            un mini-sitio, todo con los colores y fuentes de sus propias slides.
          </p>
          <ul className="diffs">
            <li>
              <strong>Slide-sync:</strong> cada bullet aparece en la palabra exacta en que lo dices.
            </li>
            <li>
              <strong>Sin video:</strong> funciona solo con slides y audio.
            </li>
            <li>
              <strong>Tu marca:</strong> colores y fuentes salen de tu PDF.
            </li>
          </ul>
          <p className="note">
            Demo sin login con una charla precargada. Dale a reproducir y mira cómo entra cada bullet.
          </p>
        </div>
        <ClipPlayer talk={talk} />
      </section>

      <section>
        <h2>Los clips de esta charla</h2>
        <div className="grid3">
          {talk.clips.map((c) => (
            <div key={c.id} className="card">
              <ClipPlayer talk={talk} clipId={c.id} />
              <h3>{c.title}</h3>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2>Cómo funciona</h2>
        <ol className="steps">
          <li><strong>Subida:</strong> PDF y audio (MP3, M4A, WAV) o MP4, directo a S3 con URL prefirmada.</li>
          <li><strong>Transcripción:</strong> Amazon Transcribe marca cada palabra con su tiempo.</li>
          <li><strong>Guion:</strong> Bedrock (Converse API, modelo por tarea) propone gancho, momentos, carrusel y posts en JSON. El código valida.</li>
          <li><strong>Render:</strong> HyperFrames en Lambda y Step Functions genera los MP4 9:16 y 16:9.</li>
          <li><strong>Publicación:</strong> mini-sitio público en Amplify Hosting.</li>
        </ol>
        <p>
          <Link href="/t/charla-demo">Ver el mini-sitio de la charla demo →</Link>
        </p>
      </section>
    </>
  );
}
