import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Eco-clip · tu charla sigue sonando",
  description:
    "Sube las slides y el audio de tu charla y recibe clips verticales con subtítulos, un carrusel y un mini-sitio con tu marca. Hackathon AWS Amplify, categoría personal-expression.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <header className="site-header">
          <Link href="/" className="logo">
            Eco<span>·</span>clip
          </Link>
          <nav>
            <Link href="/t/charla-agentcore">Mini-sitio demo</Link>
            <Link href="/costs">Costos</Link>
            <Link href="/health">Estado</Link>
            <Link href="/nueva">Cargar charla (equipo)</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          Proyecto para el AWS Amplify Competition · #personal-expression · Licencia MIT
        </footer>
      </body>
    </html>
  );
}
