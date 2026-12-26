// Control de acceso del chequeo profundo (/api/health?deep=1).
// El chequeo profundo llama a Bedrock y lo paga la cuenta: la URL de preview es pública,
// así que solo corre si el pedido trae la clave del secreto HEALTH_DEEP_KEY.
// Sin imports de "@/": se prueba con `node --test` directamente.

import { timingSafeEqual } from "node:crypto";

export const DEEP_KEY_HEADER = "x-health-key";

/** true solo si hay secreto configurado y la clave del pedido coincide (comparación de tiempo constante). */
export function deepCheckAllowed(provided: string | null | undefined, secret: string | undefined): boolean {
  if (!secret || !provided) return false;
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(secret, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
