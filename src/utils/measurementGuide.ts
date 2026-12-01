import type { MeasurementType } from '@/types/assessment'

/**
 * Como medir cada circunferência e onde ela fica na silhueta do guia (vista de frente, viewBox
 * 240 × 440). O lado direito do corpo aparece à esquerda de quem olha, como num espelho invertido.
 */
export interface MeasurementGuide {
  /** Como posicionar a fita, em poucas frases. */
  how: string
  /** Postura e detalhes que mais mudam o resultado. */
  tip: string
  /** Faixa da fita na silhueta: altura e começo/fim no eixo x. */
  band: { y: number; x1: number; x2: number }
}

const W = 240
const mirror = (band: MeasurementGuide['band']) => ({ y: band.y, x1: W - band.x2, x2: W - band.x1 })

const ARM = { y: 150, x1: 49, x2: 73 }
const FOREARM = { y: 212, x1: 42, x2: 65 }
const THIGH = { y: 305, x1: 78, x2: 116 }
const CALF = { y: 372, x1: 82, x2: 113 }

const ARM_GUIDE = {
  how: 'No ponto mais largo do bíceps, mais ou menos no meio entre o ombro e o cotovelo, com a fita na horizontal.',
  tip: 'Escolha um jeito e mantenha sempre: braço relaxado ao lado do corpo, ou contraído (cotovelo a 90°, punho fechado). Contraído dá cerca de 1 a 2 cm a mais.',
}
const FOREARM_GUIDE = {
  how: 'No ponto mais largo do antebraço, logo abaixo do cotovelo.',
  tip: 'Braço estendido à frente, palma para cima e mão relaxada (sem fechar o punho).',
}
const THIGH_GUIDE = {
  how: 'No ponto médio entre a virilha e a parte de cima do joelho, com a fita na horizontal.',
  tip: 'De pé, pés na largura do quadril e o peso igual nas duas pernas, sem contrair. Uma marca de caneta no ponto ajuda a repetir.',
}
const CALF_GUIDE = {
  how: 'No ponto mais largo da panturrilha.',
  tip: 'De pé, com o peso igual nas duas pernas e a panturrilha relaxada. Suba e desça a fita alguns centímetros até achar a maior medida.',
}

export const measurementGuide: Record<MeasurementType, MeasurementGuide> = {
  SHOULDERS: {
    how: 'Ao redor dos ombros, passando pela parte mais larga dos deltoides, na horizontal.',
    tip: 'De pé, braços relaxados ao lado do corpo. Meça ao fim de uma expiração normal, sem estufar o peito. Quase sempre precisa de outra pessoa.',
    band: { y: 101, x1: 54, x2: 186 },
  },
  CHEST: {
    how: 'Na linha dos mamilos, passando logo abaixo das axilas e reta nas costas (abaixo das escápulas).',
    tip: 'Braços relaxados, ao fim de uma expiração normal, sem estufar o peito. Confira no espelho se a fita não desceu nas costas.',
    band: { y: 132, x1: 74, x2: 166 },
  },
  WAIST: {
    how: 'No ponto mais estreito do tronco, entre a última costela e o topo do osso do quadril.',
    tip: 'Abdômen relaxado, sem encolher a barriga, ao fim de uma expiração normal. Se não houver um ponto mais estreito, use o meio entre a costela e o quadril.',
    band: { y: 204, x1: 86, x2: 154 },
  },
  ABDOMEN: {
    how: 'Na linha do umbigo, com a fita na horizontal ao redor do corpo.',
    tip: 'Abdômen relaxado, ao fim de uma expiração normal. Se preferir outro ponto (por exemplo, 5 cm acima do umbigo), anote em "Minha referência" e use sempre o mesmo.',
    band: { y: 228, x1: 83, x2: 157 },
  },
  ARM_RIGHT: { ...ARM_GUIDE, band: ARM },
  ARM_LEFT: { ...ARM_GUIDE, band: mirror(ARM) },
  FOREARM_RIGHT: { ...FOREARM_GUIDE, band: FOREARM },
  FOREARM_LEFT: { ...FOREARM_GUIDE, band: mirror(FOREARM) },
  THIGH_RIGHT: { ...THIGH_GUIDE, band: THIGH },
  THIGH_LEFT: { ...THIGH_GUIDE, band: mirror(THIGH) },
  CALF_RIGHT: { ...CALF_GUIDE, band: CALF },
  CALF_LEFT: { ...CALF_GUIDE, band: mirror(CALF) },
}

/** Dicas que valem para todas as medidas. */
export const generalMeasurementTips = [
  'Mesmo horário: de manhã, em jejum, depois de ir ao banheiro e antes de treinar (o treino incha o músculo).',
  'Fita flexível que não estica, encostada na pele sem afundar.',
  'Fita sempre na horizontal: use um espelho ou peça ajuda.',
  'Meça duas vezes; se a diferença passar de 0,5 cm, meça a terceira e use a média.',
  'Mesmo lado do corpo, mesma postura e, se possível, a mesma pessoa medindo.',
  'Compare a cada 2 a 4 semanas: variações de até 1 cm de um dia para o outro são normais.',
]

/** Diferença relativa a partir da qual vale conferir se a medida foi feita no mesmo ponto. */
export const SUSPICIOUS_CHANGE = 0.1

/** A medida nova difere muito da última (provável ponto diferente ou erro de digitação). */
export function isSuspiciousChange(current: number, previous: number): boolean {
  if (!(previous > 0) || !(current > 0)) return false
  return Math.abs(current - previous) / previous > SUSPICIOUS_CHANGE
}
