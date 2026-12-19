import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { BmMateriais as Library } from '../../../shared/icons/bm-icons';
import { MaterialService } from '../../../core/services/material.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ProfileService } from '../../../core/services/profile.service';
import { MaterialCardComponent, type ContagemPeriodo } from '../../../shared/components/material-card/material-card.component';
import { MaterialArquivoCardComponent } from '../../../shared/components/material-arquivo-card/material-arquivo-card.component';
import { UiIconComponent } from '../../../shared/components/ui/icon/ui-icon.component';
import type { MaterialArquivo, MaterialCategoria } from '../../../core/models/material';
import { TutorialVideoComponent } from '../../../shared/components/tutorial-video/tutorial-video.component';

const SUGERIDOS = 6;

@Component({
  selector: 'app-materiais-home',
  standalone: true,
  imports: [TutorialVideoComponent, MaterialCardComponent, MaterialArquivoCardComponent, UiIconComponent, RouterLink],
  templateUrl: './materiais-home.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MateriaisHomeComponent implements OnInit {
  private readonly materialService = inject(MaterialService);
  private readonly router = inject(Router);
  private readonly toast = inject(NotificationService);
  private readonly profileService = inject(ProfileService);

  protected readonly libraryIcon = Library;
  protected readonly categorias = this.materialService.categorias;
  protected readonly isLoading = this.materialService.isLoading;
  protected readonly erro = signal<string | null>(null);
  private readonly arquivos = signal<MaterialArquivo[]>([]);

  protected readonly periodo = computed(() => this.profileService.profile()?.periodo ?? null);
  protected readonly variasCategorias = computed(() => this.categorias().length > 1);

  /** Total e quebra por período de cada categoria (material sem período só entra no total). */
  protected readonly contagem = computed(() => {
    const mapa = new Map<string, { total: number; porPeriodo: ContagemPeriodo[] }>();
    for (const c of this.categorias()) {
      const doCat = this.arquivos().filter((a) => a.categoria_id === c.id);
      const periodos = [...new Set(doCat.map((a) => a.periodo).filter((p): p is number => p != null))].sort((a, b) => a - b);
      mapa.set(c.id, {
        total: doCat.length,
        // Conta o que o aluno vê ao filtrar: o material geral (sem período) aparece em todos.
        porPeriodo: periodos.map((p) => ({ periodo: p, total: doCat.filter((a) => a.periodo === p || a.periodo == null).length })),
      });
    }
    return mapa;
  });

  /**
   * Materiais do período do perfil (todos, sem período), alternando entre as categorias
   * para que nenhuma suma atrás da maior.
   */
  protected readonly sugeridos = computed(() => {
    const p = this.periodo();
    const filas = this.categorias().map((c) =>
      this.arquivos()
        .filter((a) => a.categoria_id === c.id && (p == null || a.periodo == null || a.periodo === p))
        .sort((a, b) => a.ordem - b.ordem),
    );
    const saida: MaterialArquivo[] = [];
    for (let i = 0; saida.length < SUGERIDOS && filas.some((f) => i < f.length); i++) {
      for (const fila of filas) if (i < fila.length && saida.length < SUGERIDOS) saida.push(fila[i]);
    }
    return saida;
  });

  /** "Ver todos" só faz sentido com uma categoria: com várias, o caminho são os cartões. */
  protected readonly verTodos = computed(() => {
    const cats = this.categorias();
    if (cats.length !== 1) return null;
    const p = this.periodo();
    const total = p == null ? this.arquivos().length : this.arquivos().filter((a) => a.periodo == null || a.periodo === p).length;
    return total > SUGERIDOS ? { slug: cats[0].slug, total } : null;
  });

  async ngOnInit(): Promise<void> {
    const [cats, arquivos] = await Promise.all([
      this.materialService.listarCategorias(),
      this.materialService.listarTodosArquivos(),
    ]);
    if (!cats.ok) {
      this.erro.set(cats.error);
      this.toast.error(cats.error);
      return;
    }
    // Sem os arquivos a página ainda abre: os cartões só ficam sem contagem.
    if (arquivos.ok) this.arquivos.set(arquivos.data);
  }

  protected nomeCategoria(id: string): string | null {
    return this.variasCategorias() ? (this.categorias().find((c) => c.id === id)?.titulo ?? null) : null;
  }

  protected async abrirCategoria(categoria: MaterialCategoria): Promise<void> {
    await this.router.navigate(['/dashboard/materiais', categoria.slug]);
  }

  protected async abrirArquivo(arquivo: MaterialArquivo): Promise<void> {
    const slug = this.categorias().find((c) => c.id === arquivo.categoria_id)?.slug;
    if (!slug) return;
    await this.router.navigate(['/dashboard/materiais', slug], { queryParams: { arquivo: arquivo.id } });
  }
}
