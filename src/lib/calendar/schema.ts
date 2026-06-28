/**
 * Zod schemas — Muralha defensiva contra payloads imprevisíveis do agente
 * OpenClaw (Gemma 3 4B pode alucinar chaves extras ou tipos errados).
 *
 * Estratégia: schema STRICT (.strict()) que rejeita propriedades desconhecidas.
 * Itens inválidos são descartados — não derrubam o ciclo inteiro.
 */

import { z } from 'zod';
import type { CalendarEvent } from '../../types/openclaw';

/** Schema de um único evento — rejeita chaves extras. */
export const calendarEventSchema = z
  .object({
    id:          z.string().min(1),
    title:       z.string(),
    description: z.string(),
    start:       z.string(),
    end:         z.string(),
    location:    z.string(),
  })
  .strict();

const MAX_DESCRIPTION_CHARS = 1000;

/**
 * Parseia um payload arbitrário do gateway e devolve apenas eventos válidos.
 * Eventos malformados são silenciosamente descartados.
 * Trunca `description` por defesa adicional (skill já trunca, mas defendemos
 * em camada também).
 */
export function parseCalendarEvents(raw: unknown): CalendarEvent[] {
  if (!raw || typeof raw !== 'object' || !('events' in raw)) {
    return [];
  }

  const rawEvents = (raw as { events: unknown }).events;
  if (!Array.isArray(rawEvents)) return [];

  const valid: CalendarEvent[] = [];
  for (const item of rawEvents) {
    const result = calendarEventSchema.safeParse(item);
    if (!result.success) continue;

    const ev = result.data;
    valid.push({
      ...ev,
      description: ev.description.slice(0, MAX_DESCRIPTION_CHARS),
    });
  }
  return valid;
}
