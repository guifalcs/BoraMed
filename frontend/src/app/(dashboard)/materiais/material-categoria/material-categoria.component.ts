import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { FileText, Search } from '../../../shared/icons/bm-icons';
import { MaterialService } from '../../../core/services/material.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ProfileService } from '../../../core/services/profile.service';
import { partesDoTitulo } from '../../../core/utils/material-titulo.util';
import { PdfViewerComponent } from '../../../shared/components/pdf-viewer/pdf-viewer.component';
import { MaterialArquivoCardComponent } from '../../../shared/components/material-arquivo-card/material-arquivo-card.component';
import { UiIconComponent } from '../../../shared/components/ui/icon/ui-icon.component';
import type { MaterialArquivo, MaterialCategoria } from '../../../core/models/material';

@Component({
  selector: 'app-material-categoria',
  standalone: true,
  imports: [PdfViewerComponent, UiIconComponent, MaterialArquivoCardComponent],
  templateUrl: './material-categoria.component.html',
  styleUrl: './material-categoria.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaterialCategoriaComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly materialService = inject(MaterialService);
  private readonly toast = inject(NotificationService);
  private readonly profileService = inject(ProfileService);

  protected readonly fileIcon = FileText;
  protected readonly searchIcon = Search;
  protected readonly partes = partesDoTitulo;

  protected readonly categoria = signal<MaterialCategoria | null>(null);
  protected readonly arquivos = signal<MaterialArquivo[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly erro = signal<string | null>(null);

  protected readonly termoBusca = signal('');

  /** Só os períodos que têm material viram chip. */
  protected readonly periodos = computed(() => {
    const ps = [...new Set(this.arquivos().map((a) => a.periodo).filter((p): p is number => p != null))].sort((a, b) => a - b);
    return ps.map((p) => ({ periodo: p, total: this.arquivos().filter((a) => a.periodo === p || a.periodo == null).length }));
  });

  private readonly periodoEscolhido = signal<number | null>(null);
  /** 0 = todos. Sem escolha manual, segue o período do cadastro, se ele tiver material. */
  protected readonly periodoFiltro = computed(() => {
    const escolhido = this.periodoEscolhido();
    if (escolhido != null) return escolhido;
    const doPerfil = this.profileService.profile()?.periodo ?? null;
    return doPerfil != null && this.periodos().some((p) => p.periodo === doPerfil) ? doPerfil : 0;
  });

  protected readonly arquivosFiltrados = computed<MaterialArquivo[]>(() => {
    const termo = this.termoBusca().trim().toLowerCase();
    const periodo = this.periodoFiltro();
    return this.arquivos().filter(
      (a) =>
        // periodo null = material geral, aparece em qualquer período.
        (periodo === 0 || a.periodo == null || a.periodo === periodo) &&
        (!termo || a.titulo.toLowerCase().includes(termo) || (a.descricao ?? '').toLowerCase().includes(termo)),
    );
  });

  protected readonly arquivoSelecionado = signal<MaterialArquivo | null>(null);
  protected readonly signedUrl = signal<string | null>(null);
  protected readonly loadingUrl = signal(false);

  /** Anterior/próximo dentro da lista que o aluno estava vendo (mesmo filtro). */
  protected readonly vizinhos = computed(() => {
    const lista = this.arquivosFiltrados();
    const atual = this.arquivoSelecionado();
    const i = atual ? lista.findIndex((a) => a.id === atual.id) : -1;
    return {
      posicao: i + 1,
      total: lista.length,
      anterior: i > 0 ? lista[i - 1] : null,
      proximo: i >= 0 && i < lista.length - 1 ? lista[i + 1] : null,
    };
  });

  private arquivoPedido: string | null = null;

  constructor() {
    // O arquivo aberto vive na URL (?arquivo=id): o "voltar" do celular volta para a lista.
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((q) => {
      this.arquivoPedido = q.get('arquivo');
      this.sincronizarLeitor();
    });
  }

  async ngOnInit(): Promise<void> {
    const slug = this.route.snapshot.paramMap.get('categoriaSlug') ?? '';

    const catResult = await this.materialService.buscarCategoriaPorSlug(slug);
    if (!catResult.ok) {
      this.erro.set(catResult.error);
      this.isLoading.set(false);
      return;
    }
    this.categoria.set(catResult.data);

    const arquivosResult = await this.materialService.listarArquivos(catResult.data.id);
    if (arquivosResult.ok) {
      this.arquivos.set(arquivosResult.data);
    } else {
      this.toast.error(arquivosResult.error);
    }

    this.isLoading.set(false);
    this.sincronizarLeitor();
  }

  private sincronizarLeitor(): void {
    const id = this.arquivoPedido;
    if (!id) {
      this.arquivoSelecionado.set(null);
      this.signedUrl.set(null);
      return;
    }
    const arquivo = this.arquivos().find((a) => a.id === id);
    if (arquivo) void this.carregar(arquivo);
  }

  private async carregar(arquivo: MaterialArquivo): Promise<void> {
    if (this.arquivoSelecionado()?.id === arquivo.id) return;
    this.arquivoSelecionado.set(arquivo);
    this.signedUrl.set(null);
    this.loadingUrl.set(true);
    document.getElementById('mat-topo')?.scrollIntoView?.({ block: 'start' });

    const result = await this.materialService.getSignedUrl(arquivo.storage_path);
    // O aluno pode ter trocado de arquivo enquanto a URL chegava.
    if (this.arquivoSelecionado()?.id !== arquivo.id) return;
    this.loadingUrl.set(false);

    if (result.ok) {
      this.signedUrl.set(result.data);
    } else {
      this.toast.error(result.error);
    }
  }

  protected abrirArquivo(arquivo: MaterialArquivo): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: { arquivo: arquivo.id } });
  }

  protected fecharViewer(): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: {} });
  }

  protected voltar(): void {
    void this.router.navigate(['/dashboard/materiais']);
  }

  protected escolherPeriodo(periodo: number): void {
    this.periodoEscolhido.set(periodo);
  }

  protected atualizarBusca(valor: string): void {
    this.termoBusca.set(valor);
  }

  protected rotulo(arquivo: MaterialArquivo): string {
    const p = partesDoTitulo(arquivo.titulo);
    return p.numero ? `${p.sigla} ${p.numero} · ${p.titulo}` : p.titulo;
  }
}
