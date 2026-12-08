// The local browser tests can record scripted outcomes for long campaign regressions.
export const testDiceEntry = import.meta.env.DEV && import.meta.env.VITE_SOLO_TEST_DICE === 'true'
