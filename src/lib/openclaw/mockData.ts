import type { DiffPayload } from '../../types/openclaw';

/** Mock de DiffPayload para desenvolvimento sem agente OpenClaw ativo. */
export const MOCK_DIFF_PAYLOAD: DiffPayload = {
  timestamp: new Date().toISOString(),
  suggestions: [
    {
      id: 'sug-001',
      type: 'ADD',
      field: 'Participação em Evento',
      oldValue: null,
      newValue: 'Workshop de IA Generativa — UFMG, 15/03/2026',
      status: 'PENDING',
      sourceEventId: 'evt-abc-001',
    },
    {
      id: 'sug-002',
      type: 'UPDATE',
      field: 'Título de Palestra',
      oldValue: 'Inteligência Artificial na Educação',
      newValue: 'IA Generativa e o Futuro da Educação Superior',
      status: 'PENDING',
      sourceEventId: 'evt-abc-002',
    },
    {
      id: 'sug-003',
      type: 'REMOVE',
      field: 'Projeto de Pesquisa',
      oldValue: 'Análise de Sentimentos em Redes Sociais (encerrado)',
      newValue: null,
      status: 'PENDING',
      sourceEventId: 'evt-abc-003',
    },
    {
      id: 'sug-004',
      type: 'ADD',
      field: 'Orientação de Mestrado',
      oldValue: null,
      newValue: 'Aluno: João Silva — Tema: NLP aplicado ao Direito',
      status: 'PENDING',
      sourceEventId: 'evt-abc-004',
    },
  ],
};
