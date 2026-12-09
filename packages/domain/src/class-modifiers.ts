// Divine Grace (p. 53) references Bless and an undefined spell in Alpha 5.
export const holyDiverSaves = {
  bless: { pt: 'Bênção · +d4 na rolagem de resistência.', en: 'Bless · +d4 to the Save roll.' },
}

export const holyDiverSaveInEnglish = (text: string) => Object.values(holyDiverSaves).find(({ pt }) => pt === text)?.en
