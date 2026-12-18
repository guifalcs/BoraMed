import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { MaterialService } from '../../../core/services/material.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ProfileService } from '../../../core/services/profile.service';
import type { MaterialArquivo } from '../../../core/models/material';
import { MaterialCategoriaComponent } from './material-categoria.component';

const arq = (id: string, periodo: number | null, ordem: number): MaterialArquivo => ({
  id, categoria_id: 'c', topico_id: null, titulo: `APG ${ordem} · Tema ${id}`, descricao: null, storage_path: id,
  mime_type: 'application/pdf', tamanho_bytes: null, periodo, ordem, ativo: true, criado_em: '',
});

async function montar(arquivos: MaterialArquivo[], periodo: number | null) {
  TestBed.configureTestingModule({
    imports: [MaterialCategoriaComponent],
    providers: [
      provideRouter([]),
      { provide: NotificationService, useValue: { error: () => undefined } },
      { provide: ProfileService, useValue: { profile: signal({ periodo }) } },
      {
        provide: MaterialService,
        useValue: {
          buscarCategoriaPorSlug: () => Promise.resolve({ ok: true, data: { id: 'c', slug: 'c', titulo: 'Resumos APG', descricao: null } }),
          listarArquivos: () => Promise.resolve({ ok: true, data: arquivos }),
          getSignedUrl: () => Promise.resolve({ ok: true, data: 'blob:x' }),
        },
      },
    ],
  });
  const f = TestBed.createComponent(MaterialCategoriaComponent);
  f.detectChanges();
  await f.whenStable();
  // ngOnInit encadeia promessas que o whenStable (sem zone) não acompanha. Relógio real: um
  // spec anterior no mesmo worker pode ter deixado o falso ligado.
  vi.useRealTimers();
  await new Promise((r) => setTimeout(r));
  f.detectChanges();
  return f;
}

const textos = (el: HTMLElement, sel: string) => Array.from(el.querySelectorAll(sel)).map((n) => n.textContent?.replace(/\s+/g, ' ').trim());

describe('MaterialCategoriaComponent', () => {
  it('abre no período do perfil e mostra só os períodos que têm material', async () => {
    const f = await montar([arq('a', 1, 1), arq('b', 2, 2), arq('g', null, 3)], 2);
    const el = f.nativeElement as HTMLElement;
    expect(textos(el, '.mt-filtro')).toEqual(['1º período · 2', '2º período · 2', 'Todos']);
    expect(textos(el, '.mt-filtro--on')).toEqual(['2º período · 2']);
    expect(el.querySelectorAll('app-material-arquivo-card').length).toBe(2);
  });

  it('período do perfil sem material cai em "Todos"', async () => {
    const f = await montar([arq('a', 1, 1), arq('b', 2, 2)], 5);
    expect(textos(f.nativeElement, '.mt-filtro--on')).toEqual(['Todos']);
  });

  it('anterior e próximo seguem a lista filtrada', async () => {
    const f = await montar([arq('a', 1, 1), arq('b', 2, 2), arq('c', 1, 3), arq('d', 1, 4)], 1);
    const c = f.componentInstance as unknown as { carregar(a: MaterialArquivo): Promise<void>; vizinhos(): { posicao: number; total: number; anterior: MaterialArquivo | null; proximo: MaterialArquivo | null } };
    await c.carregar(arq('c', 1, 3));
    const v = c.vizinhos();
    expect([v.posicao, v.total, v.anterior?.id, v.proximo?.id]).toEqual([2, 3, 'a', 'd']);
  });
});
