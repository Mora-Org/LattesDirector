/**
 * Testes — Zod shield para payloads do agente OpenClaw (Step 4.2)
 *
 * Cenário: o Gemma 3 4B pode devolver JSON com:
 *  - chaves extras alucinadas
 *  - tipos errados
 *  - itens malformados misturados com itens válidos
 *
 * A muralha Zod deve descartar lixo silenciosamente e manter os bons.
 */

import { describe, it, expect } from 'vitest';
import { parseCalendarEvents } from '../../../src/lib/calendar/schema';

const validEvent = {
  id: 'ev-1',
  title: 'Defesa de TCC',
  description: 'Banca examinadora',
  start: '2026-06-01T14:00:00-03:00',
  end: '2026-06-01T16:00:00-03:00',
  location: 'Sala 301',
};

describe('parseCalendarEvents — formato base', () => {
  it('retorna array vazio para input não-objeto', () => {
    expect(parseCalendarEvents(null)).toEqual([]);
    expect(parseCalendarEvents(undefined)).toEqual([]);
    expect(parseCalendarEvents('string')).toEqual([]);
    expect(parseCalendarEvents(42)).toEqual([]);
  });

  it('retorna array vazio quando falta a chave events', () => {
    expect(parseCalendarEvents({})).toEqual([]);
    expect(parseCalendarEvents({ items: [validEvent] })).toEqual([]);
  });

  it('retorna array vazio quando events não é array', () => {
    expect(parseCalendarEvents({ events: 'not-array' })).toEqual([]);
    expect(parseCalendarEvents({ events: { 0: validEvent } })).toEqual([]);
  });

  it('parseia evento válido', () => {
    const result = parseCalendarEvents({ events: [validEvent] });
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual(validEvent);
  });
});

describe('parseCalendarEvents — Zod shield contra alucinação do agente', () => {
  it('descarta evento com chave extra alucinada', () => {
    const malformed = { ...validEvent, summary: 'agente inventou', cor: '#fff' };
    const result = parseCalendarEvents({ events: [malformed] });
    expect(result).toEqual([]);
  });

  it('descarta evento sem id', () => {
    const noId = { ...validEvent, id: '' };
    expect(parseCalendarEvents({ events: [noId] })).toEqual([]);
  });

  it('descarta evento com tipo errado', () => {
    const wrongType = { ...validEvent, start: 12345 };
    expect(parseCalendarEvents({ events: [wrongType] })).toEqual([]);
  });

  it('descarta evento com campo faltando', () => {
    const { location: _location, ...missing } = validEvent;
    expect(parseCalendarEvents({ events: [missing] })).toEqual([]);
  });

  it('mantém os válidos e descarta os ruins no mesmo payload', () => {
    const result = parseCalendarEvents({
      events: [
        validEvent,
        { ...validEvent, id: 'ev-2', extraKey: 'lixo' }, // ruim
        { ...validEvent, id: 'ev-3' }, // bom
        null,                          // ruim
        { id: 'ev-4' },                // ruim, campos faltando
      ],
    });
    expect(result).toHaveLength(2);
    expect(result.map((e) => e.id)).toEqual(['ev-1', 'ev-3']);
  });
});

describe('parseCalendarEvents — truncamento de description', () => {
  it('trunca description a 1000 chars', () => {
    const long = 'A'.repeat(5000);
    const result = parseCalendarEvents({
      events: [{ ...validEvent, description: long }],
    });
    expect(result).toHaveLength(1);
    expect(result[0].description).toHaveLength(1000);
    expect(result[0].description).toBe('A'.repeat(1000));
  });

  it('mantém description curta intacta', () => {
    const result = parseCalendarEvents({
      events: [{ ...validEvent, description: 'curto' }],
    });
    expect(result[0].description).toBe('curto');
  });
});
