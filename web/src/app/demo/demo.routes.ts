import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { AvatarPage } from './avatar/avatar.page';
import { ChallengePage } from './challenge/challenge.page';
import { DemoStateService } from './demo-state.service';
import { HomePage } from './home/home.page';
import { DemoLayout } from './layout/demo-layout';
import { LoginPage } from './login/login.page';
import { MyWorkPage } from './my-work/my-work.page';
import { ProfilePage } from './profile/profile.page';
import { ThemePage } from './theme/theme.page';
import { TracksPage } from './tracks/tracks.page';

export const demoAuthGuard: CanActivateFn = () =>
  inject(DemoStateService).signedIn() || inject(Router).createUrlTree(['/entrar']);

export const demoRoutes: Routes = [
  // Página inicial pública (T-25). Vem antes do grupo protegido, que não tem mais filho vazio.
  {
    path: '',
    pathMatch: 'full',
    component: HomePage,
    title: 'Página inicial · SkillQuest (demonstração)',
  },
  { path: 'entrar', component: LoginPage, title: 'Entrar · SkillQuest (demonstração)' },
  {
    path: '',
    component: DemoLayout,
    canActivate: [demoAuthGuard],
    children: [
      {
        path: 'meu-trabalho',
        component: MyWorkPage,
        title: 'Meu trabalho · SkillQuest (demonstração)',
      },
      { path: 'trilhas', component: TracksPage, title: 'Trilhas · SkillQuest (demonstração)' },
      { path: 'perfil', component: ProfilePage, title: 'Perfil · SkillQuest (demonstração)' },
      { path: 'avatar', component: AvatarPage, title: 'Avatar · SkillQuest (demonstração)' },
      { path: 'tema', component: ThemePage, title: 'Tema · SkillQuest (demonstração)' },
      {
        path: 'desafio/:id',
        component: ChallengePage,
        title: 'Desafio · SkillQuest (demonstração)',
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
