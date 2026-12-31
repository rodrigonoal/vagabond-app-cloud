export const holyDiverSaves = {
  bless: { pt: 'Bênção · +d4 na rolagem de Resistência.', en: 'Bless · +d4 to the Save roll.' },
}

export const holyDiverSaveInEnglish = (text: string) => Object.values(holyDiverSaves).find(({ pt }) => pt === text)?.en
