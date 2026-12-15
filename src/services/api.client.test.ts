import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  apiRequest,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from './api.client';

describe('api.client', () => {
  it('almacena, recupera y elimina el token JWT en localStorage', () => {
    expect(getStoredToken()).toBeNull();
    setStoredToken('jwt-demo');
    expect(getStoredToken()).toBe('jwt-demo');
    setStoredToken(null);
    expect(getStoredToken()).toBeNull();
  });

  it('envía Authorization Bearer y Content-Type JSON en peticiones exitosas', async () => {
    setStoredToken('token-123');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const res = await apiRequest<{ ok: boolean }>('/ejercicios', {
      method: 'POST',
      body: { nombre: 'Sentadilla' },
    });

    expect(res).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/ejercicios$/),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer token-123',
          'Content-Type': 'application/json',
        }),
      }),
    );
  });

  it('limpia token y dispara onUnauthorizedHandler ante 401 si no se omite', async () => {
    setStoredToken('expired-token');
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: ['Token inválido.', 'Reintente.'] }), {
          status: 401,
        }),
      ),
    );

    await expect(apiRequest('/auth/me')).rejects.toThrow(ApiError);
    expect(getStoredToken()).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    setUnauthorizedHandler(null);
  });

  it('propaga ApiError con mensaje del servidor ante errores 4xx sin limpiar si skipAuthRedirect es true', async () => {
    setStoredToken('keep-token');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: 'Credenciales inválidas' }), {
          status: 401,
        }),
      ),
    );

    await expect(
      apiRequest('/auth/login', { method: 'POST', body: {}, skipAuthRedirect: true }),
    ).rejects.toMatchObject({
      status: 401,
      message: 'Credenciales inválidas',
    });
    expect(getStoredToken()).toBe('keep-token');
  });
});
