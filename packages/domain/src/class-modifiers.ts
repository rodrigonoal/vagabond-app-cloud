export const holyDiverSaves = {
  bless: { pt: 'Bênção · +d4 na rolagem de Resistência.', en: 'Bless · +d4 to the Save roll.' },
}

export const holyDiverSaveInEnglish = (text: string) => Object.values(holyDiverSaves).find(({ pt }) => pt === text)?.en

export function spellSlingerThreshold(classId: string | undefined, level: number) {
  return classId === 'sorcerer' ? 20 - Math.floor(level / 4) : 20
}

export function valorReduction(classId: string | undefined, level: number) {
  return classId === 'fighter' ? Math.floor((level + 2) / 4) : 0
}
