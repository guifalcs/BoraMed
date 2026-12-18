import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { MaterialService } from '../../../core/services/material.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ProfileService } from '../../../core/services/profile.service';
import type { MaterialArquivo, MaterialCategoria } from '../../../core/models/material';
import { MateriaisHomeComponent } from './materiais-home.component';

const cat = (id: string, ordem: number): MaterialCategoria => ({
  id, slug: id, titulo: id.toUpperCase(), descricao: null, icone: 'BookOpen', gradiente: '#000', ordem, ativo: true, criado_em: '',
});
const arq = (id: string, categoria_id: string, periodo: number | null, ordem: number): MaterialArquivo => ({
  id, categoria_id, topico_id: null, titulo: `APG ${ordem} · ${id}`, descricao: null, storage_path: id, mime_type: 'application/pdf',
  tamanho_bytes: null, periodo, ordem, ativo: true, criado_em: '',
});

async function montar(categorias: MaterialCategoria[], arquivos: MaterialArquivo[], periodo: number | null) {
  const cats = signal<MaterialCategoria[]>([]);
  TestBed.configureTestingModule({
    imports: [MateriaisHomeComponent],
    providers: [
      provideRouter([]),
      { provide: NotificationService, useValue: { error: () => undefined } },
      { provide: ProfileService, useValue: { profile: signal({ periodo }) } },
      {
        provide: MaterialService,
        useValue: {
          categorias: cats,
          isLoading: signal(false),
          listarCategorias: () => { cats.set(categorias); return Promise.resolve({ ok: true, data: categorias }); },
          listarTodosArquivos: () => Promise.resolve({ ok: true, data: arquivos }),
        },
      },
    ],
  });
  const f = TestBed.createComponent(MateriaisHomeComponent);
  f.detectChanges();
  await f.whenStable();
  // ngOnInit encadeia promessas que o whenStable (sem zone) não acompanha. Relógio real: um
  // spec anterior no mesmo worker pode ter deixado o falso ligado.
  vi.useRealTimers();
  await new Promise((r) => setTimeout(r));
  f.detectChanges();
  return f.nativeElement as HTMLElement;
}

describe('MateriaisHomeComponent', () => {
  it('conta por categoria e período e sugere só o período do perfil (mais os gerais), na ordem das categorias', async () => {
    const el = await montar(
      [cat('a', 0), cat('b', 1)], // o serviço já entrega ordenado por "ordem"
      [arq('b1', 'b', 1, 1), arq('a2', 'a', 2, 1), arq('a1', 'a', 1, 2), arq('ag', 'a', null, 3)],
      1,
    );
    const cartoes = Array.from(el.querySelectorAll('app-material-card')).map((c) => c.textContent?.replace(/\s+/g, '') ?? '');
    // "a": 3 no total; o geral (sem período) conta em cada período, como no filtro da lista.
    expect(cartoes).toEqual(['3A1ºperíodo·22ºperíodo·2Abrir→', '1B1ºperíodo·1Abrir→']);
    const sugeridos = Array.from(el.querySelectorAll('app-material-arquivo-card')).map((c) => c.textContent ?? '');
    // Alterna entre as categorias: a1, b1, depois o geral de "a".
    expect(sugeridos.map((t) => t.match(/\b(a1|ag|b1|a2)\b/)?.[1])).toEqual(['a1', 'b1', 'ag']);
    expect(el.textContent).toContain('Do seu período');
  });

  it('sem período no perfil mostra "Para começar" com todos', async () => {
    const el = await montar([cat('a', 0)], [arq('a1', 'a', 1, 1), arq('a2', 'a', 2, 2)], null);
    expect(el.textContent).toContain('Para começar');
    expect(el.querySelectorAll('app-material-arquivo-card').length).toBe(2);
  });
});
