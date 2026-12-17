import { describe, expect, it } from 'vitest';
import { temSessaoGuardada } from './sessao-guardada.util';

describe('temSessaoGuardada', () => {
  it('reconhece o cookie de sessão, inteiro ou em pedaços, em qualquer posição', () => {
    expect(temSessaoGuardada('sb-gakvktwtdunljojghpff-auth-token=base64-abc')).toBe(true);
    expect(
      temSessaoGuardada('_ga=1; sb-127-auth-token.0=base64-abc; sb-127-auth-token.1=def'),
    ).toBe(true);
  });

  it('não confunde outros cookies com sessão', () => {
    expect(temSessaoGuardada('')).toBe(false);
    expect(temSessaoGuardada('_ga=1; tema=sb-127-auth-token; outro-sb-127-auth-token=x')).toBe(
      false,
    );
  });
});
