/**
 * Testes — ConfigPage / Google Calendar (Step 4.2)
 *
 * Verifica:
 *  - botão Conectar fica desabilitado até os 2 campos estarem preenchidos
 *  - submit dispara connectGoogleCalendar com os argumentos corretos
 *  - Client Secret é limpo da memória do form após sucesso
 *  - mensagem de erro aparece em caso de falha
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfigPage } from '../../../src/pages/ConfigPage';

// Mock do módulo OAuth — não queremos abrir browser nem invocar Tauri nos testes
const connectMock = vi.fn();
vi.mock('../../../src/lib/calendar/oauth', () => ({
  connectGoogleCalendar: (...args: unknown[]) => connectMock(...args),
}));

beforeEach(() => {
  connectMock.mockReset();
});

describe('ConfigPage — Google Calendar card', () => {
  it('renderiza form com Client ID, Client Secret e botão Conectar', () => {
    render(<ConfigPage />);
    expect(screen.getByLabelText('Client ID')).toBeInTheDocument();
    expect(screen.getByLabelText('Client Secret')).toBeInTheDocument();
    expect(screen.getByTestId('gcal-connect-btn')).toBeInTheDocument();
  });

  it('Client Secret é input type=password', () => {
    render(<ConfigPage />);
    const secretInput = screen.getByLabelText('Client Secret') as HTMLInputElement;
    expect(secretInput.type).toBe('password');
  });

  it('botão Conectar fica desabilitado quando campos estão vazios', () => {
    render(<ConfigPage />);
    const btn = screen.getByTestId('gcal-connect-btn') as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
  });

  it('botão Conectar habilita quando ambos os campos têm valor', async () => {
    const user = userEvent.setup();
    render(<ConfigPage />);
    const btn = screen.getByTestId('gcal-connect-btn') as HTMLButtonElement;

    await user.type(screen.getByLabelText('Client ID'), 'meu-client-id');
    expect(btn.disabled).toBe(true); // ainda falta o secret

    await user.type(screen.getByLabelText('Client Secret'), 'meu-secret');
    expect(btn.disabled).toBe(false);
  });

  it('submit dispara connectGoogleCalendar com os args corretos', async () => {
    connectMock.mockResolvedValueOnce(undefined);

    const user = userEvent.setup();
    render(<ConfigPage />);

    await user.type(screen.getByLabelText('Client ID'), 'cid-123');
    await user.type(screen.getByLabelText('Client Secret'), 'GOCSPX-abc');
    await user.click(screen.getByTestId('gcal-connect-btn'));

    await waitFor(() => {
      expect(connectMock).toHaveBeenCalledTimes(1);
      expect(connectMock).toHaveBeenCalledWith('cid-123', 'GOCSPX-abc');
    });
  });

  it('Client Secret é limpo do DOM após sucesso', async () => {
    connectMock.mockResolvedValueOnce(undefined);

    const user = userEvent.setup();
    render(<ConfigPage />);

    await user.type(screen.getByLabelText('Client ID'), 'cid-1');
    await user.type(screen.getByLabelText('Client Secret'), 'super-secret');
    await user.click(screen.getByTestId('gcal-connect-btn'));

    await waitFor(() => {
      const secretInput = screen.getByLabelText('Client Secret') as HTMLInputElement;
      expect(secretInput.value).toBe('');
    });
  });

  it('mostra mensagem de erro quando connectGoogleCalendar falha', async () => {
    connectMock.mockRejectedValueOnce(new Error('Google rejeitou o code'));

    const user = userEvent.setup();
    render(<ConfigPage />);

    await user.type(screen.getByLabelText('Client ID'), 'cid');
    await user.type(screen.getByLabelText('Client Secret'), 'sec');
    await user.click(screen.getByTestId('gcal-connect-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('gcal-error')).toHaveTextContent('Google rejeitou o code');
    });
  });

  it('trim aplicado ao Client ID antes de submeter', async () => {
    connectMock.mockResolvedValueOnce(undefined);

    const user = userEvent.setup();
    render(<ConfigPage />);

    await user.type(screen.getByLabelText('Client ID'), '  cid-trim  ');
    await user.type(screen.getByLabelText('Client Secret'), 'sec');
    await user.click(screen.getByTestId('gcal-connect-btn'));

    await waitFor(() => {
      expect(connectMock).toHaveBeenCalledWith('cid-trim', 'sec');
    });
  });
});
