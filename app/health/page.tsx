import { REGION, modelFor } from "@/lib/models";

export const dynamic = "force-dynamic";

export default function Health() {
  const rows: Array<[string, string]> = [
    ["Estado", "ok"],
    ["Versión", process.env.APP_VERSION ?? "local"],
    ["Región", REGION],
    ["Modelo del guion", modelFor("script")],
    ["Modelo slide-sync", modelFor("slidesync")],
    ["Modelo barato", modelFor("cheap")],
    ["Demo", "estática, no depende de la base de datos"],
  ];
  return (
    <section>
      <h1>Estado</h1>
      <table>
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k}><th>{k}</th><td><code>{v}</code></td></tr>
          ))}
        </tbody>
      </table>
      <p className="note">
        JSON en <a href="/api/health">/api/health</a>. Con <code>?deep=1</code> y el header <code>x-health-key</code> hace una llamada mínima a cada modelo (solo para el equipo: tiene costo).
      </p>
    </section>
  );
}
