import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';
import { ProfileService } from '../services/profile.service';

/**
 * Flag do MCP do aluno ("Conecte sua IA"): com `environment.mcpAluno` desligado,
 * só admin chega na rota. A checagem de plano segue no `tierAvancadoGuard`.
 */
export const mcpAlunoGuard: CanActivateFn = async () => {
  if (environment.mcpAluno) return true;

  const auth = inject(AuthService);
  const profileService = inject(ProfileService);
  const router = inject(Router);

  await auth.initialize();
  if (!auth.isAuthenticated()) return router.createUrlTree(['/login']);
  if (!profileService.profile()) await profileService.loadProfile();

  const papel = profileService.profile()?.papel;
  return papel === 'admin' || papel === 'super_admin' ? true : router.createUrlTree(['/dashboard']);
};
