/** El servidor explica el motivo en `error`; si no vino (sin red, 5xx sin cuerpo) queda el texto genérico. */
export function mensajeDeError(e: unknown, porDefecto: string): string {
  return (e as { response?: { data?: { error?: string } } })?.response?.data?.error ?? porDefecto
}
