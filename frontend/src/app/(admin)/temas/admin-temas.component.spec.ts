import { TestBed } from '@angular/core/testing';
import { describe, it, expect, vi } from 'vitest';
import { AdminTemasComponent } from './admin-temas.component';
import { AdminService, AdminTema } from '../../core/services/admin.service';
import { NotificationService } from '../../core/services/notification.service';

const tema = (id: string, nome: string, disciplina_id: string | null = null): AdminTema => ({
  id, nome, disciplina_id, parent_id: null, tipos_prova: null, criado_em: '2026-12-01T12:00:00Z',
});

const TEMAS = [
  tema('1', 'Resposta Imunológica', 'd-soi'),
  tema('2', 'Ciclo Cardíaco', 'd-sop'),
  tema('3', 'Glicólise'),
  ...Array.from({ length: 25 }, (_, i) => tema(`x${i}`, `Tema extra ${i}`)),
];

interface CompApi {
  ngOnInit(): Promise<void>;
  temasFiltrados(): AdminTema[];
  temasPagina(): AdminTema[];
  pagina(): number;
  mudarPagina(p: number): void;
  atualizarBusca(valor: string): void;
}

async function setup(): Promise<CompApi> {
  const admin = {
    listarTemas: vi.fn().mockResolvedValue({ ok: true, data: TEMAS }),
    listarDisciplinas: vi.fn().mockResolvedValue({
      ok: true,
      data: [{ id: 'd-soi', sigla: 'SOI I', periodo: 1 }, { id: 'd-sop', sigla: 'SOP II', periodo: 2 }],
    }),
  };
  await TestBed.configureTestingModule({
    imports: [AdminTemasComponent],
    providers: [
      { provide: AdminService, useValue: admin },
      { provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn() } },
    ],
  })
    .overrideComponent(AdminTemasComponent, { set: { template: '' } })
    .compileComponents();
  const comp = TestBed.createComponent(AdminTemasComponent).componentInstance as unknown as CompApi;
  await comp.ngOnInit();
  return comp;
}

describe('AdminTemasComponent — busca', () => {
  it('sem termo mostra todos', async () => {
    const comp = await setup();
    expect(comp.temasFiltrados()).toHaveLength(TEMAS.length);
  });

  it('ignora maiúsculas e acentos no nome', async () => {
    const comp = await setup();
    comp.atualizarBusca('  IMUNOLOGICA ');
    expect(comp.temasFiltrados().map((t) => t.id)).toEqual(['1']);
  });

  it('acha pela sigla da disciplina', async () => {
    const comp = await setup();
    comp.atualizarBusca('sop');
    expect(comp.temasFiltrados().map((t) => t.id)).toEqual(['2']);
  });

  it('volta para a 1ª página ao buscar', async () => {
    const comp = await setup();
    comp.mudarPagina(1);
    expect(comp.pagina()).toBe(1);
    comp.atualizarBusca('glico');
    expect(comp.pagina()).toBe(0);
    expect(comp.temasPagina().map((t) => t.id)).toEqual(['3']);
  });
});
