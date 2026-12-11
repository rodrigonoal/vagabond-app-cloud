export const sessionCriteria = ['quest', 'failure', 'boss', 'hindered', 'discovery', 'treasure'] as const
export type SessionCriterion = typeof sessionCriteria[number]

export const sessionXpQuestions: Readonly<Record<SessionCriterion, readonly [string, string]>> = {
  quest: ['Concluiu uma missão?', 'Completed a quest?'],
  failure: ['Fracassou e deixou o fracasso se resolver?', 'Failed and allowed the failure to resolve?'],
  boss: ['Derrotou um inimigo chefe?', 'Defeated a boss enemy?'],
  hindered: ['Passou em um teste com Desvantagem?', 'Passed a hindered check?'],
  discovery: ['Fez uma descoberta?', 'Made a discovery?'],
  treasure: ['Saqueou tesouros no valor de pelo menos 50 ouros?', 'Looted at least 50 gold worth of treasure?'],
}
