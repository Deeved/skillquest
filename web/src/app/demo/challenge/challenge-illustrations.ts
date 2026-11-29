import { Component, Type } from '@angular/core';

// Ilustrações dos desafios. Cada SVG de content/ilustracoes/ é usado diretamente como template,
// sem cópia nem innerHTML: o desenho, os textos e a descrição (aria-label) ficam só em content/.

@Component({
  selector: 'app-back-case-art',
  templateUrl: '../content/ilustracoes/back-caso.svg',
})
export class BackCaseArt {}

@Component({
  selector: 'app-back-solution-art',
  templateUrl: '../content/ilustracoes/back-solucao.svg',
})
export class BackSolutionArt {}

@Component({
  selector: 'app-front-case-art',
  templateUrl: '../content/ilustracoes/front-caso.svg',
})
export class FrontCaseArt {}

@Component({
  selector: 'app-front-solution-art',
  templateUrl: '../content/ilustracoes/front-solucao.svg',
})
export class FrontSolutionArt {}

@Component({
  selector: 'app-mobile-case-art',
  templateUrl: '../content/ilustracoes/mobile-caso.svg',
})
export class MobileCaseArt {}

@Component({
  selector: 'app-mobile-solution-art',
  templateUrl: '../content/ilustracoes/mobile-solucao.svg',
})
export class MobileSolutionArt {}

@Component({
  selector: 'app-qa-case-art',
  templateUrl: '../content/ilustracoes/qa-caso.svg',
})
export class QaCaseArt {}

@Component({
  selector: 'app-qa-solution-art',
  templateUrl: '../content/ilustracoes/qa-solucao.svg',
})
export class QaSolutionArt {}

@Component({
  selector: 'app-po-case-art',
  templateUrl: '../content/ilustracoes/po-caso.svg',
})
export class PoCaseArt {}

@Component({
  selector: 'app-po-solution-art',
  templateUrl: '../content/ilustracoes/po-solucao.svg',
})
export class PoSolutionArt {}

export interface ChallengeIllustrations {
  /** Acompanha "Pedido e cenário". */
  case: Type<unknown>;
  /** Acompanha "Solução da IA". */
  solution: Type<unknown>;
}

/** Ilustrações por id de desafio do conteúdo. */
export const CHALLENGE_ILLUSTRATIONS: Readonly<Record<string, ChallengeIllustrations>> = {
  back: { case: BackCaseArt, solution: BackSolutionArt },
  front: { case: FrontCaseArt, solution: FrontSolutionArt },
  mobile: { case: MobileCaseArt, solution: MobileSolutionArt },
  qa: { case: QaCaseArt, solution: QaSolutionArt },
  po: { case: PoCaseArt, solution: PoSolutionArt },
};
