import { expectChoice, optionValues, selectChoice } from './selection'
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { ancestries as ancestryCatalog } from '@vagabond/rulebook/people';
import { skillIds } from '@vagabond/rulebook/character-rules';
import { advancedPlayClass } from '../fixtures/class-play';
import {
	chooseCatalog,
	chooseCatalogName,
	openCatalog,
	reasonTraining,
} from './catalog';
import { downloadCharacter, expectSheetExport } from './export';
import { openNavigation, switchNavigationLanguage } from './account-navigation';

const ancestries = [
	'Humano',
	'Anão',
	'Elfo',
	'Hobbit',
	'Draconato',
	'Goblin',
	'Orc',
];

test('apresenta a Fúria revisada e as duas concessões do Orc sem pré-requisitos', async ({ page }) => {
	await page.goto('/');
	await chooseCatalog(page, 'ancestry', 'orc');
	await chooseCatalog(page, 'heroClass', 'barbarian');
	const grants = await openCatalog(page, 'perk-ancestry-beefy');
	const options = await grants.locator('[data-option-id]:not([data-option-id=""])').evaluateAll((entries) => entries.map((entry) => entry.getAttribute('data-option-id')));
	expect(options.sort()).toEqual(['bully', 'pack-mule']);
	await grants.locator('[data-option-id="pack-mule"]').click();
	await page.reload();
	await expect(page.locator('#perk-ancestry-beefy')).toHaveAttribute('data-selected-id', 'pack-mule');
	const rage = page.locator('#habilidades details').filter({ has: page.locator('summary').getByText('Fúria', { exact: true }) });
	await rage.locator('summary').click();
	await expect(rage.locator('.ability-copy > p')).toHaveCount(3);
	await expect(rage).toContainText('aumente em uma categoria os dados de dano das suas armas');
	await expect(rage).not.toContainText('1 minuto');
});

test.describe('leitura de habilidades com toque', () => {
	test.use({ hasTouch: true });

	test('distingue regras e dicas em português e em inglês', async ({ page }) => {
		await page.goto('/');
		await chooseCatalog(page, 'ancestry', 'goblin');
		const abilities = page.locator('#habilidades');
		await chooseCatalog(page, 'heroClass', 'alchemist');
		const catalyze = abilities.locator('details').filter({ has: page.locator('summary').getByText('Catálise', { exact: true }) });
		await catalyze.locator('summary').click();
		await expect(catalyze.locator('.ability-copy')).toContainText('Você ganha a habilidade Mãos Rápidas.');
		await expect(catalyze.locator('strong.mechanic-key').filter({ hasText: /^Ação$/ })).toHaveCount(2);

		await chooseCatalog(page, 'heroClass', 'barbarian');
		const rage = abilities.locator('details').filter({ has: page.locator('summary').getByText('Fúria', { exact: true }) });
		await rage.locator('summary').click();
		const tooltip = page.getByRole('tooltip');
		const berserk = rage.getByRole('button', { name: 'Em Fúria', exact: true });
		const turn = rage.getByText('Turno', { exact: true }).first();
		await expect(berserk).toHaveCSS('text-decoration-style', 'dotted');
		await expect(berserk).toHaveCSS('color', await turn.evaluate((node) => getComputedStyle(node).color));
		await berserk.tap();
		await expect(tooltip).toContainText('Suas únicas Ações permitidas');
		await berserk.press('Escape');
		await expect(tooltip).toHaveCount(0);

		await page.getByRole('button', { name: 'EN — English', exact: true }).click();
		const englishRage = abilities.locator('details').filter({ has: page.locator('summary').getByText('Rage', { exact: true }) });
		if ((await englishRage.getAttribute('open')) === null) await englishRage.locator('summary').click();
		await expect(englishRage.locator('.ability-copy > p')).toHaveCount(3);
		const englishBerserk = englishRage.getByRole('button', { name: 'Berserk', exact: true }).first();
		await englishRage.locator('summary').focus();
		await page.keyboard.press('Tab');
		await expect(englishBerserk).toBeFocused();
		await expect(tooltip).toContainText('You can only take the Attack');
		await englishBerserk.press('Escape');
		await expect(tooltip).toHaveCount(0);
	});
});

// Number of filled Complexity symbols on the 18 Playing panels, Alpha 4 pp. 29–63.
const complexity = new Map([
	['Alquimista', 4],
	['Bárbaro', 2],
	['Bardo', 2],
	['Dançarino', 2],
	['Druida', 3],
	['Guerreiro', 1],
	['Pistoleiro', 3],
	['Caçador', 2],
	['Clérigo', 3],
	['Cavaleiro Arcano', 4],
	['Mercador', 3],
	['Pugilista', 2],
	['Paladino', 3],
	['Ladino', 2],
	['Feiticeiro', 3],
	['Vanguarda', 3],
	['Bruxo', 3],
	['Mago', 3],
]);

async function setDice(page: Page, sides: number | number[], faces: number[]) {
    await page.evaluate(({ sides, faces }) => {
        const original = Math.random
        Math.random = () => {
            const face = faces.shift()
            if (!faces.length) Math.random = original
            const dieSides = typeof sides === 'number' ? sides : sides.shift()
            return face === undefined || dieSides === undefined ? original() : (face - 0.5) / dieSides
        }
    }, { sides, faces })
}

test('mantém escolhas manuais e sorteia um exemplo de Foco nos dois idiomas', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/')
    await chooseCatalog(page, 'ancestry', 'elf')
    await chooseCatalog(page, 'heroClass', 'luminary')
    await selectChoice(page.locator('#array'), '7')
    await expect(page.locator("#array")).toHaveText('7 / 7 / 3 / 3 / 2 / 2')
    await expectChoice(page.locator('#might'), '')
    await expectChoice(page.locator('#awareness'), '')
    await expect(page.locator('#skill-training-table input:checked:not(:disabled)')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Distribuir valores livres' })).toBeEnabled()
    await expect(page.getByRole('button', { name: 'Preencher treinos livres' })).toBeDisabled()
    const play = page.locator('.sheet-mode button[aria-describedby="creation-next"]')
    await expect(play).toBeDisabled()
    await expect(page.locator('#creation-next')).toBeVisible()
    await page.getByText('Conjuração, Concentração e Formas de Entrega', { exact: true }).click()
    const castingHelp = page.locator('.casting-guidance')
    await castingHelp.getByRole('button', { name: 'Foco', exact: true }).first().click()
    const trinketHelp = page.getByRole('tooltip')
    await expect(trinketHelp).toContainText('duas mãos livres')
    await page.keyboard.press('Escape')
    await expect(trinketHelp).toHaveCount(0)
    await page.getByText('Exemplos de Focos', { exact: true }).click()
    await expect(castingHelp.getByRole('button', { name: /^Rolar d20 · Foco/ })).toHaveCount(4)
    await setDice(page, 20, [20])
    await castingHelp.getByRole('button', { name: 'Rolar d20 · Foco arcano' }).click()
    await expect(castingHelp.getByText('Leque de penas de coruja', { exact: true })).toBeVisible()
    await switchNavigationLanguage(page)
    await expect(castingHelp.getByText('Fan of owl feathers', { exact: true })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
})

test('rola Draconato na tabela d24 e sorteia a Resistência separadamente', async ({ page }) => {
    await page.goto('/')
    const index = ancestryCatalog.findIndex(({ id }) => id === 'draken')
    await setDice(page, [6, 8], [Math.floor(index / 8) * 2 + 1, index % 8 + 1])
    await page.getByRole('button', { name: 'Rolar d24 · Ancestralidade' }).click()
    await expect(page.locator('#ancestry')).toHaveText('Draconato')
    const element = page.getByRole('combobox', { name: 'Elemento dracônico' })
    await expectChoice(element, '')
    await setDice(page, 4, [4])
    await page.getByRole('button', { name: 'Rolar d4 · Elemento dracônico' }).click()
    await expectChoice(element, 'shock')
    const identity = page.locator('#identidade .identity-extra')
    await identity.locator(':scope > summary').click()
    await expect(identity.locator('.text-blocks > details > summary')).toHaveText([
        'Sopro do Dragão', 'Escamas', 'Resistência Dracônica',
    ])
    await page.getByRole('button', { name: 'EN — English', exact: true }).click()
    await expect(page.getByRole('combobox', { name: 'Draconic element' })).toHaveText('Shock')
})

test('oferece Básico antes de Alquimista, com apenas o equipamento comum', async ({ page }) => {
    await page.goto('/#ficha')
    const options = await openCatalog(page, 'pack-input')
    const packs = options.getByRole('option').and(options.locator('[data-option-id]:not([data-option-id=""])'))
    await expect(packs.nth(0)).toHaveText('Básico')
    await expect(packs.nth(1)).toContainText('Alquimista')
    await packs.first().click()
    await expect(page.locator('#pack')).toHaveAttribute('data-selected-id', 'basic')
    await expect(page.locator('#balance')).toHaveText('2 o 85 p')
    await page.locator('#pack summary').click()
    await expect(page.locator('#pack .plain-list li')).toHaveText([
        /^1 × mochila$/i, /^1 × saco de dormir$/i, /^5 × rações de viagem$/i, /^2 × tocha básica$/i, /^1 × cantil$/i,
    ])
    await expect(page.getByRole('checkbox', { name: 'Equipar · Mochila', exact: true })).toBeChecked()
})

test('mostra e devolve valores repetidos no cabeçalho de Atributos', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 })
    await page.goto('/')
    const slots = page.locator('#atributos .attribute-budget > span')
    const clear = page.getByRole('button', { name: 'Limpar atributos' })
    await expect(slots).toHaveCount(0)
    await selectChoice(page.locator('#array'), '2')
    await expect(slots).toHaveText(['6', '6', '4', '4', '3', '3'])
    await setDice(page, 8, [8])
    await page.getByRole('button', { name: 'Rolar d8 · Valores' }).click()
    await expect(slots).toHaveText(['7', '7', '3', '3', '2', '2'])
    await selectChoice(page.locator('#might'), '7')
    await expect(slots).toHaveText(['—', '7', '3', '3', '2', '2'])
    await selectChoice(page.locator('#dexterity'), '7')
    await expect(slots).toHaveText(['—', '—', '3', '3', '2', '2'])
    // A repeat of the same d8 result also starts with every score unassigned.
    await setDice(page, 8, [8])
    await page.getByRole('button', { name: 'Rolar d8 · Valores' }).click()
    await expectChoice(page.locator('#array'), '7')
    await expectChoice(page.locator('#might'), '')
    await expectChoice(page.locator('#dexterity'), '')
    await expect(slots).toHaveText(['7', '7', '3', '3', '2', '2'])
    await selectChoice(page.locator('#might'), '7')
    await selectChoice(page.locator('#dexterity'), '7')
    await selectChoice(page.locator('#might'), '')
    await expect(slots).toHaveText(['—', '7', '3', '3', '2', '2'])
    await selectChoice(page.locator('#awareness'), '3')
    await selectChoice(page.locator('#array'), '2')
    await expectChoice(page.locator('#dexterity'), '')
    await expectChoice(page.locator('#awareness'), '3')
    await expect(page.getByText(/Escolhas retiradas após a alteração/)).toHaveCount(0)
    await selectChoice(page.locator('#array'), '7')
    await chooseCatalog(page, 'heroClass', 'barbarian')
    const distribute = page.getByRole('button', { name: 'Distribuir valores livres' })
    await distribute.click()
    await expectChoice(page.locator('#awareness'), '3')
    await expect(slots).toHaveText(['—', '—', '—', '—', '—', '—'])
    await expect(distribute).toBeDisabled()
    await clear.click()
    await expect(clear).toBeDisabled()
    await expect(distribute).toBeEnabled()
    await expectChoice(page.locator('#array'), '7')
    await expectChoice(page.locator('#might'), '')
    await expectChoice(page.locator('#dexterity'), '')
    await expect(slots).toHaveText(['7', '7', '3', '3', '2', '2'])
})

test('distribui o bônus humano junto dos atributos sem substituir a escolha manual', async ({ page }) => {
    await page.goto('/')
    await chooseCatalog(page, 'ancestry', 'human')
    await chooseCatalog(page, 'heroClass', 'barbarian')
    await selectChoice(page.locator('#array'), '2')

    const distribute = page.getByRole('button', { name: 'Distribuir valores livres' })
    const potential = page.locator('#potential')
    await distribute.click()
    await expectChoice(potential, 'might')
    await expectChoice(page.locator('#might'), '6')
    await expect(page.locator('.stat-cell:has(#might) > strong')).toHaveText('Total 7')
    await page.reload()
    await expectChoice(potential, 'might')
    await expect(distribute).toBeDisabled()

    await selectChoice(page.locator('#might'), '')
    await selectChoice(potential, 'reason')
    await distribute.click()
    await expectChoice(potential, 'reason')
    await expectChoice(page.locator('#might'), '6')
    await expect(distribute).toBeDisabled()
})

test('rola classe, valores e pacote na criação e preenche somente treinos livres', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 })
    await page.goto('/')
    await chooseCatalog(page, 'ancestry', 'elf')
    await setDice(page, 20, [20, 10])
    await page.getByRole('button', { name: 'Rolar d20 · Classe' }).click()
    await expect(page.locator('#heroClass')).toHaveText('Clérigo')
    await setDice(page, 8, [8])
    await page.getByRole('button', { name: 'Rolar d8 · Valores' }).click()
    await expectChoice(page.locator('#array'), '7')
    await expectChoice(page.locator('#awareness'), '')
    await page.getByRole('button', { name: 'Distribuir valores livres' }).click()
    await expectChoice(page.locator('#awareness'), '7')
    const values = await page.locator('#atributos .stat-cell [role="combobox"]').evaluateAll((fields) =>
      fields.map((field) => Number(field.getAttribute('data-choice-value'))).sort((a, b) => b - a))
    expect(values).toEqual([7, 7, 3, 3, 2, 2])
    const medicine = reasonTraining(page, 'medicine')
    await medicine.check()
    await page.getByRole('button', { name: 'Preencher treinos livres' }).click()
    await expect(medicine).toBeChecked()
    await expect(page.locator('#skill-training-count')).toHaveText(/^(\d+)\/\1 Treinamentos escolhidos$/)
    await expect(page.getByRole('button', { name: 'Preencher treinos livres' })).toBeDisabled()
    await setDice(page, 6, [2, 2])
    await page.getByRole('button', { name: 'Rolar d66 · Pacote inicial' }).click()
    await expect(page.locator('#pack')).toHaveAttribute('data-selected-id', 'conman')
    await expect(page.locator('#pack-input')).toHaveText('Vigarista')
    await expect(page.getByRole('checkbox', { name: 'Equipar · Mochila', exact: true })).toBeChecked()
    await expect(page.getByRole('checkbox', { name: 'Equipar · Armadura Leve', exact: true })).toBeChecked()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    await page.setViewportSize({ width: 1440, height: 900 })
    const perks = page.locator('#habilidades')
    const eyes = perks.locator('summary').filter({ hasText: 'Visão Aguçada' })
    await expect(eyes.locator('small')).toHaveText('Elfo')
    await eyes.click()
    await expect(perks.getByText(/testes de Detecção baseados na visão/i)).toBeVisible()
    const affinity = perks.locator('summary').filter({ hasText: 'Afinidade Mágica' })
    await expect(affinity.locator('small')).toHaveText('Elfo')
    await affinity.click()
    await expect(perks.getByText(/desconto de 1 Mana/)).toBeVisible()
    await expect(perks.getByText('Aptidão Élfica', { exact: true })).toHaveCount(0)
    const identity = page.locator('#identidade .identity-extra')
    await identity.locator(':scope > summary').click()
    const ancestrySummary = identity.getByRole('region', { name: 'Ancestralidade' })
    await expect(ancestrySummary.locator('.text-blocks > details > summary')).toHaveText([
        'Aptidão Élfica', 'Visão Aguçada', 'Afinidade Mágica',
    ])
    await expect(ancestrySummary).toContainText('Detecção, Medicina')
    await expect(identity.getByRole('region', { name: 'Classe' })).toBeVisible()
    await identity.getByText('Aptidão Élfica', { exact: true }).click()
    await expect(identity.getByText(/treinado em Detecção e em mais uma perícia/)).toBeVisible()
})

test('sorteia talentos e feitiços elegíveis sem repetir o que já foi escolhido', async ({ page }) => {
    await page.goto('/')
    await chooseCatalog(page, 'ancestry', 'elf')
    await chooseCatalog(page, 'heroClass', 'magus')
    await selectChoice(page.locator('#array'), '2')
    await page.getByRole('button', { name: 'Distribuir valores livres' }).click()
    const perk = page.locator('#perk-initial')
    const options = await openCatalog(page, 'perk-initial')
    const eligible = await options.locator('[data-option-id]:not([data-option-id=""])').evaluateAll((entries) =>
        entries.map((option) => option.getAttribute('data-option-id')))
    await page.keyboard.press('Escape')
    await setDice(page, 1, [1])
    await perk.getByRole('button', { name: 'Sortear habilidade' }).click()
    expect(eligible).toContain(await perk.getAttribute('data-selected-id'))
    await chooseCatalog(page, 'spell-class-1', 'ward')
    const classSlot = page.locator('#spell-class-2')
    const rollClassSpell = classSlot.getByRole('button', { name: 'Sortear feitiço' })
    const learnedDamage = classSlot.locator('summary').getByRole('img', { name: /^Dano:/ })
    await setDice(page, 1, [1])
    await rollClassSpell.click()
    await expect(learnedDamage).toBeVisible()
    await expect(classSlot.getByRole('combobox').getByRole('img', { name: /^Dano:/ })).toHaveCount(0)
    const first = await classSlot.getAttribute('data-selected-id')
    await classSlot.locator('summary').click()
    await setDice(page, 1, [1])
    await rollClassSpell.click()
    await expect(classSlot).not.toHaveAttribute('data-selected-id', first!)
    await expect(learnedDamage).toBeVisible()
    await expect(classSlot.locator('details')).toHaveJSProperty('open', false)
    const chosenClassSpell = await classSlot.getAttribute('data-selected-id')
    await chooseCatalog(page, 'perk-initial', 'magical-secret')
    const elf = page.locator('#spell-elf')
    const secret = page.locator('#perk-spell-initial')
    await setDice(page, 1, [1])
    await elf.getByRole('button', { name: 'Sortear feitiço' }).click()
    await setDice(page, 1, [1])
    await secret.getByRole('button', { name: 'Sortear feitiço' }).click()
    expect(new Set(['ward', chosenClassSpell, await elf.getAttribute('data-selected-id'), await secret.getAttribute('data-selected-id')]).size).toBe(4)
    await expect(elf).not.toHaveAttribute('data-selected-id', '')
    await expect(secret).not.toHaveAttribute('data-selected-id', '')
})

test('separa as habilidades e os treinamentos por origem no resumo de Identidade', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/#ficha')
    await chooseCatalog(page, 'ancestry', 'harpy')
    await chooseCatalog(page, 'heroClass', 'barbarian')
    await page.getByText('Feminino', { exact: true }).click()
    const identity = page.locator('#identidade .identity-extra')
    await identity.getByText('Habilidades e treinamentos', { exact: true }).click()
    const ancestry = identity.getByRole('region', { name: 'Ancestralidade' })
    const classGroup = identity.getByRole('region', { name: 'Classe' })
    await expect(identity.getByRole('heading')).toHaveCount(0)
    const entries = '.text-blocks > details > summary'
    await expect(ancestry.locator(entries)).toHaveText(['Voo de Harpia', 'Canto Enfeitiçante'])
    await expect(classGroup.locator(entries)).toHaveText(['FúriaNível 1', 'IraNível 1', 'Superar LimitesNível 1'])
    const song = ancestry.locator(entries).filter({ hasText: 'Canto Enfeitiçante' })
    await expect(song.getByRole('img', { name: 'Avanço' })).toBeVisible()
    await expect(song.getByRole('img')).toHaveCount(1)
    await expect(classGroup.locator(entries).filter({ hasText: 'Fúria' }).getByRole('img', { name: 'Ofensiva' })).toBeVisible()
    await expect(identity.locator('.perk-requirement-chip')).toHaveCount(0)
    await expect(classGroup).toContainText('Armas Brancas, Sobrevivência')
    expect((await ancestry.boundingBox())!.y).toBeCloseTo((await classGroup.boundingBox())!.y)
    await expect(classGroup.locator(entries).filter({ hasText: 'Dilacerar' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Editar nível', exact: true }).click()
    await selectChoice(page.getByRole('dialog', { name: 'Editar nível' }).getByLabel('Nível do personagem'), '4')
    await expect(page.getByRole('button', { name: 'Editar nível', exact: true })).toHaveText('Nível 4')
    await expect(classGroup.locator(entries).filter({ hasText: 'Dilacerar' })).toHaveCount(0)
    await page.evaluate((choices) => {
        localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
    }, { ...advancedPlayClass('barbarian', 4), ancestry: 'harpy', ancestryCastSkill: 'performance', tracking: undefined })
    await page.reload()
    const edit = page.getByRole('button', { name: 'Editar', exact: true })
    if (await edit.getAttribute('aria-pressed') === 'false') await edit.click()
    await identity.locator(':scope > summary').click()
    await expect(classGroup.locator(entries).filter({ hasText: 'Dilacerar' })).toContainText('Nível 4')

    await chooseCatalog(page, 'ancestry', 'dwarf')
    await chooseCatalog(page, 'heroClass', 'merchant')
    const dwarf = identity.getByRole('region', { name: 'Ancestralidade' })
    const merchant = identity.getByRole('region', { name: 'Classe' })
    await expect(dwarf.locator(entries).filter({ hasText: 'Visão Noturna' })).toBeVisible()
    await expect(merchant.locator(entries).filter({ hasText: 'Mãos Rápidas' })).toBeVisible()
    await expect(dwarf.locator(entries).filter({ hasText: 'Mãos Rápidas' })).toHaveCount(0)
    await expect(merchant.locator(entries).filter({ hasText: 'Visão Noturna' })).toHaveCount(0)

    await page.setViewportSize({ width: 360, height: 800 })
    expect((await merchant.boundingBox())!.y).toBeGreaterThan((await dwarf.boundingBox())!.y)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
    await switchNavigationLanguage(page)
    await expect(identity.getByRole('region', { name: 'Ancestry' })).toBeVisible()
    await expect(identity.getByRole('region', { name: 'Class' }).locator(entries).filter({ hasText: 'Deft Hands' })).toBeVisible()
})

test('o elfo pode escolher qualquer perícia para a Conjuração ancestral, mesmo quando muda de classe', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/')
    await chooseCatalog(page, 'ancestry', 'elf')
    await chooseCatalog(page, 'heroClass', 'fighter')
    await selectChoice(page.locator('#array'), '2')
    await selectChoice(page.locator('#awareness'), '6')
    await selectChoice(page.locator('#reason'), '4')
    const elfSkill = page.getByRole('combobox', { name: 'Perícia de Conjuração', exact: true })
    await expect(page.getByRole('combobox', { name: 'Feitiço de Afinidade mágica', exact: true })).toBeVisible()
    await expectChoice(elfSkill, '')
    expect((await optionValues(elfSkill)).sort()).toEqual(
        ['', ...skillIds].sort(),
    )
    await setDice(page, 2, [1])
    await page.getByRole('button', { name: 'Sortear perícia', exact: true }).click()
    await expectChoice(elfSkill, 'detect')
    await selectChoice(elfSkill, 'finesse')
    await reasonTraining(page, 'finesse').check()
    await chooseCatalog(page, 'spell-elf', 'guide')
    const summaryToggle = page.locator('.editor-summary > details > summary')
    if (await summaryToggle.isVisible()) await summaryToggle.click()
    const castRow = page.locator('#combate').getByRole('row').filter({
        has: page.getByRole('rowheader', { name: 'Conjurar', exact: true }),
    })
    const elfCast = page.locator('#combate').getByRole('row').filter({
        has: page.getByRole('rowheader', { name: 'Conjurar Marca Mística', exact: true }),
    })
    await expect(castRow).toHaveCount(0)
    await expect(elfCast).toContainText('Acuidade')
    await chooseCatalog(page, 'heroClass', 'wizard')
    await expectChoice(elfSkill, 'finesse')
    await selectChoice(elfSkill, 'craft')
    await page.reload()
    await expectChoice(elfSkill, 'craft')
    if (await summaryToggle.isVisible()) await summaryToggle.click()
    await expect(castRow).toContainText('Arcanismo 12')
    await expect(elfCast).toContainText('Ofício')
    const elfSpell = page.locator('#spell-elf > details')
    await elfSpell.locator('summary').getByText('Marca Mística', { exact: true }).click()
    await expect(elfSpell).not.toContainText('Dificuldade')
    await expect(elfSpell).toContainText('1 Mana de desconto na Forma de Entrega')
})

test('sorteia a Conjuração ancestral pela menor dificuldade ou usa a perícia da classe conjuradora', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/#ficha')
    await chooseCatalog(page, 'ancestry', 'water-kindled')
    const fixedSpell = page.locator('#magia .known-spells > details')
    await expect(fixedSpell).toHaveCount(1)
    await expect(fixedSpell).toHaveJSProperty('open', false)
    await fixedSpell.locator('summary').click()
    await expect(fixedSpell).toContainText('Afinidade ancestral: 1 Mana de desconto')
    const skill = page.getByRole('combobox', { name: 'Perícia de Conjuração ancestral' })
    const roll = page.getByRole('button', { name: 'Sortear perícia', exact: true })
    await expectChoice(skill, '')
    await expect(roll).toBeDisabled()
    await chooseCatalog(page, 'heroClass', 'barbarian')
    await expectChoice(skill, '')
    await selectChoice(page.locator('#array'), '7')
    await selectChoice(page.locator('#might'), '3')
    await selectChoice(page.locator('#dexterity'), '7')
    await selectChoice(page.locator('#awareness'), '3')
    await selectChoice(page.locator('#reason'), '2')
    await selectChoice(page.locator('#presence'), '2')
    await setDice(page, 2, [1])
    await roll.click()
    await expectChoice(skill, 'finesse')
    await setDice(page, 2, [2])
    await roll.click()
    await expectChoice(skill, 'sneak')
    await reasonTraining(page, 'finesse').check()
    await roll.click()
    await expectChoice(skill, 'finesse')
    await selectChoice(skill, '')
    await chooseCatalog(page, 'heroClass', 'sorcerer')
    await expectChoice(skill, 'influence')
    await selectChoice(skill, 'sneak')
    await roll.click()
    await expectChoice(skill, 'influence')
    await chooseCatalog(page, 'heroClass', 'wizard')
    await expectChoice(skill, 'arcana')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
})

test('expõe as descrições das ancestralidades e os 18 valores de complexidade em português por padrão', async ({
	page,
}) => {
	await page.goto('/');
	await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
	await expect(
		page.getByRole('button', { name: 'PT — Português', exact: true }),
	).toHaveAttribute('aria-pressed', 'true');
	await expect(
		page.getByRole('heading', { name: 'Velocidades', exact: true }),
	).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Resistências', exact: true })).toBeVisible();
	await expect(
		page.getByRole('button', { name: /^Fortitude/ }),
	).toHaveAccessibleDescription(/Resista a venenos/);
	await expect(page.getByLabel('Descrição e notas de jogo')).toHaveCount(0);
	await expect(page.locator('.choice-description')).toHaveCount(0);
	await expect(
		page.getByText('Comparar ancestralidades', { exact: true }),
	).toHaveCount(0);
	await expect(
		page.getByText('Comparar classes', { exact: true }),
	).toHaveCount(0);
	for (const name of ancestries) {
		await chooseCatalogName(page, 'ancestry', name);
		const description = page.locator('#ancestry-help p');
		await expect(description).toBeVisible();
		expect(
			(await description.innerText()).match(/[^.!?]+[.!?](?=\s|$)/g),
		).toHaveLength(1);
	}

	for (const [name, value] of complexity) {
		await chooseCatalogName(page, 'heroClass', name);
		const description = page.locator('#class-help');
		await expect(
			description.getByRole('img', {
				name: `Dificuldade de jogar · ${value} de 5`,
			}),
		).toBeVisible();
		await expect(description.locator('[data-filled="true"]')).toHaveCount(
			value,
		);
		await expect(description.locator('[data-filled]')).toHaveCount(5);
		expect(
			(await description.locator('p').innerText()).match(
				/[^.!?]+[.!?](?=\s|$)/g,
			),
		).toHaveLength(1);
	}

	await chooseCatalog(page, 'ancestry', 'halfling');
	await chooseCatalog(page, 'heroClass', 'revelator');
	await expect(
		page
			.locator('.choice-description')
			.filter({ hasText: 'O paladino' })
			.getByRole('img', { name: 'Dificuldade de jogar · 3 de 5' }),
	).toBeVisible();
	await page
		.getByRole('button', { name: 'EN — English', exact: true })
		.click();
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await expect(
		page.getByRole('combobox', { name: 'Ancestry', exact: true }),
	).toHaveText('Halfling');
	await expect(
		page.getByRole('combobox', { name: 'Class', exact: true }),
	).toHaveText('Revelator');
	await openCatalog(page, 'heroClass');
	await expect(page.locator('[data-option-id="revelator"]')).toContainText(
		'Revelator',
	);
	await page.keyboard.press('Escape');
	await expect(
		page
			.locator('.choice-description')
			.filter({ hasText: 'The revelator' })
			.getByRole('img', { name: 'Class difficulty · 3 of 5' }),
	).toBeVisible();
});

test('mantém os nomes editoriais e as chaves estáveis no JSON em português', async ({
	page,
}) => {
	await page.goto('/');
	await chooseCatalog(page, 'ancestry', 'halfling');
	await chooseCatalog(page, 'heroClass', 'magus');
	await selectChoice(page.locator('#array'), '2');
	const scores = {
		might: 4,
		dexterity: 6,
		awareness: 6,
		reason: 3,
		presence: 3,
		luck: 4,
	};
	for (const [stat, score] of Object.entries(scores))
		await selectChoice(page.locator(`#${stat}`), String(score));
	await reasonTraining(page, 'detect').check();
	await reasonTraining(page, 'brawl').check();
	for (const [id, value] of [
		['perk-initial', 'pack-mule'],
		['spell-class-1', 'burn'],
		['spell-class-2', 'ward'],
	]) {
		await chooseCatalog(page, id, value);
	}
	const download = await downloadCharacter(page);
	const data = JSON.parse(await readFile(await download.path(), 'utf8'));
	expect(data.idioma).toBe('pt-BR');
	expect(data.identidade.ancestralidade).toMatchObject({
		id: 'halfling',
		nome: 'Hobbit',
	});
	expect(data.identidade.classe).toMatchObject({
		id: 'magus',
		nome: 'Cavaleiro Arcano',
	});

	const gender = page.getByRole('radiogroup', {
		name: 'Gênero do personagem',
	});
	await gender.getByText('Feminino', { exact: true }).click();
	await expect(gender.getByRole('radio', { name: 'Feminino' })).toBeChecked();
	await expect(page.locator('#heroClass')).toHaveText('Cavaleira Arcana');
	await expect(page.locator('#class-help')).toContainText(
		'A cavaleira arcana combina',
	);
	const feminineDownload = await downloadCharacter(page);
	const feminineData = JSON.parse(
		await readFile(await feminineDownload.path(), 'utf8'),
	);
	expect(feminineData.identidade.genero).toBe('feminine');
	expect(feminineData.identidade.classe).toEqual({
		id: 'magus',
		nome: 'Cavaleira Arcana',
	});
	expect(feminineData.escolhas).toEqual(data.escolhas);

	await page.getByRole('button', { name: 'Jogar', exact: true }).click();
	await expect(page.locator('.character-identity-line')).toHaveText(
		'Hobbit · Cavaleira Arcana',
	);
	await page.getByRole('link', { name: 'Referência', exact: true }).click();
	await page
		.getByRole('navigation', { name: 'Catálogos de regras' })
		.getByRole('link', { name: 'Classes' })
		.click();
	await expect(page.getByRole('main').getByRole('searchbox')).toHaveCount(0);
	await page
		.getByRole('button', { name: 'Ver classe Cavaleira Arcana' })
		.click();
	await expect(
		page.getByRole('dialog', { name: 'Cavaleira Arcana' }),
	).toContainText('A cavaleira arcana combina');
	await page.keyboard.press('Escape');
	await page
		.getByRole('button', { name: 'EN — English', exact: true })
		.click();
	await expect(
		page.getByRole('button', { name: 'View class Magus' }),
	).toBeVisible();
	await page.getByRole('link', { name: 'Sheet', exact: true }).click();
	await expect(page.locator('.character-identity-line')).toHaveText(
		'Halfling · Magus',
	);
});

test('consulta regras no celular offline sem alterar a ficha, a exportação ou o idioma da ficha', async ({
	context,
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	await chooseCatalog(page, 'ancestry', 'dwarf');
	await chooseCatalog(page, 'heroClass', 'rogue');
	await page.getByLabel('Nome do personagem').fill('Hazel');
	await selectChoice(page.locator('#array'), '2');
	const scores = {
		might: 4,
		dexterity: 6,
		awareness: 6,
		reason: 3,
		presence: 3,
		luck: 4,
	};
	for (const [stat, score] of Object.entries(scores))
		await selectChoice(page.locator(`#${stat}`), String(score));
	await reasonTraining(page, 'detect').check();
	await reasonTraining(page, 'survival').check();
	await chooseCatalog(page, 'perk-initial', 'ambusher');
	await page.getByRole('button', { name: 'Jogar', exact: true }).click();
	await expect(page.getByRole('button', { name: /sortear|rolar d|preencher treinos|distribuir atributos/i })).toHaveCount(0);
	await expect(
		page.getByRole('heading', { name: 'Anotações', exact: true }),
	).toHaveCount(0);
	await expect(
		page.getByRole('link', { name: 'Anotações', exact: true }),
	).toHaveCount(0);
	await expect(page.getByLabel('Descrição e notas de jogo')).toHaveCount(0);

	const exportFile = async () => {
		const download = await downloadCharacter(page);
		expect(download.suggestedFilename()).toBe('hazel-vagabond.json');
		return readFile(await download.path(), 'utf8');
	};
	const before = await exportFile();
	await context.setOffline(true);
	await openNavigation(page);
	const navigation = page.getByRole('navigation', { name: 'Navegação principal' });
	await expect(navigation.getByRole('link')).toHaveText([
		'Ficha', 'Guia do Jogador', 'Referência', 'Sobre',
	]);
	const aboutLink = navigation.getByRole('link', { name: 'Sobre', exact: true });
	await aboutLink.press('Enter');
	const about = page.locator('#sobre');
	await expect(about).toBeFocused();
	await expect(page.locator('.main-nav a[href="#sobre"]')).toHaveAttribute('aria-current', 'page');
	await expect(about.getByRole('heading', { name: 'Sobre o Vagabond Codex' })).toBeVisible();
	await expect(about).toContainText('Taron “Indestructoboy” Pounds');
	await expect(about.getByRole('region', { name: 'Um Núcleo Simples e Ágil' })).toContainText('role 1d20');
	const customization = about.getByRole('region', { name: 'Profunda e Personalizável' });
	await expect(customization).toContainText('Desde o nível 1');
	await expect(customization).toContainText('Metamorfose');
	await expect(
		about.getByRole('link', { name: 'Livro oficial na Land of the Blind' }),
	).toHaveAttribute('href', 'https://landoftheblind.myshopify.com/');
	const guideLink = page.getByRole('link', {
		name: 'Guia do Jogador',
		exact: true,
	});
	await openNavigation(page);
	await guideLink.focus();
	await page.keyboard.press('Enter');
	const guide = page.getByRole('main');
	await expect(guide).toBeFocused();
	await expect(
		guide.getByRole('heading', { name: 'Guia do Jogador' }),
	).toBeVisible();
	await expect(guide.getByRole('heading', { name: 'Sobre o Vagabond Codex' })).toHaveCount(0);
	const ruleHeadings = guide.locator('.guide-category > h2');
	const categories = guide.getByRole('combobox', {
		name: 'Ir para categoria',
	});
	await expect(categories).toBeVisible();
	const [firstCategory] = await optionValues(categories, true);
	await selectChoice(categories, firstCategory!);
	await expect(guide.locator(`#${firstCategory} h2`)).toBeFocused();
	await expect(page.locator('.main-nav a[href="#guia"]')).toHaveAttribute('aria-current', 'page');
	await expect(page.getByRole('button', { name: 'Arquivos da ficha', exact: true })).toHaveCount(0);
	await expect(ruleHeadings).toHaveCount(12);
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= window.innerWidth,
		),
	).toBe(true);

	const search = guide.getByRole('searchbox', { name: 'Buscar regras' });
	await search.fill('critico dificuldade');
	await expect(
		guide.getByText('Testes, Dificuldade e Críticos', { exact: true }),
	).toBeVisible();
	await expect(guide.getByText(/20 natural é um crítico/)).toBeVisible();
	const critBenefits = guide.locator('.guide-rule').filter({
		has: page.getByRole('heading', { name: 'O que Fazer num Crítico' }),
	});
	await expect(critBenefits.getByRole('listitem')).toHaveCount(3);
	await search.fill('Hinder');
	await expect(
		guide.getByText('Vantagem e Desvantagem', { exact: true }),
	).toBeVisible();
	const modifiers = guide
		.locator('.guide-text p')
		.filter({ hasText: 'subtraia 1d6' });
	await expect(modifiers).toBeVisible();
	await expect(modifiers.getByRole('button', { name: 'Vantagem', exact: true })).toBeVisible();
	await expect(modifiers.getByRole('button', { name: 'Desvantagem', exact: true })).toBeVisible();
	await expect(guide.getByText(/Com duas Vantagens e uma Desvantagem/)).toBeVisible();
	await search.fill('Trinket');
	await expect(
		guide.getByText('Foco de Conjuração', { exact: true }),
	).toBeVisible();
	await expect(
		guide
			.locator('.guide-text p')
			.filter({ hasText: 'as duas mãos livres ou com um Foco em mãos' }),
	).toBeVisible();
	await expect(
		guide
			.locator('.guide-text p')
			.filter({ hasText: 'Ressonância harmônica' }),
	).toContainText('instrumento musical');
	await search.fill('Concentracao');
	await expect(
		guide.getByText('Concentração, Duração e Efeitos Contínuos', {
			exact: true,
		}),
	).toBeVisible();
	await search.fill('Formas de Entrega');
	const figures = guide.locator('.guide-delivery figure');
	await expect(figures).toHaveCount(9);
	await expect(figures.first()).toBeVisible();
	for (const diagram of await figures.getByRole('img').all()) {
		await diagram.scrollIntoViewIfNeeded();
		await expect(diagram).toHaveJSProperty('naturalWidth', 1860);
	}
	await expect(guide.getByRole('img', { name: 'A área circular tem o conjurador no centro.' })).toBeVisible();
	await expect(guide.getByRole('img', { name: 'A esfera tem seu próprio centro à distância.' })).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => window.innerWidth));
	await search.fill('Tempo e rituais');
	const time = guide.getByRole('table', { name: 'Unidades de tempo' });
	await expect(time.getByRole('rowheader')).toHaveText(['Rodada', 'Cena', 'Jornada']);
	await expect(time.getByText('6 horas · 36 Cenas')).toBeVisible();
	await search.fill('velocidade base');
	const speed = guide.getByRole('table', { name: 'Velocidade base' });
	await expect(speed.getByRole('rowheader')).toHaveText(['2–3', '4–5', '6–7']);
	await expect(speed.getByRole('cell')).toHaveText(['10 m', '5', '12 m', '6', '14 m', '7']);
	await expect(guide.getByText(/Cada quadrado mede 2 m/)).toBeVisible();
	await search.fill('alcance áreas visão sentidos');
	const ranges = guide.getByRole('table', { name: 'Alcances de combate' });
	await expect(ranges.getByRole('rowheader')).toHaveText(['Imediato', 'Próximo', 'Distante']);
	await expect(ranges.getByRole('cell')).toHaveText(['Até 2 m', 'Até 1', 'Mais de 2 m até 12 m', 'Mais de 1 até 6',
		'Mais de 12 m, à vista na Cena', 'Mais de 6']);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => window.innerWidth));
	await search.fill('dados de estudo');
	await expect(guide.getByText(/resultado é 15/)).toBeVisible();
	await search.fill('capacidade espaços carga');
	await expect(guide.getByText(/sete flechas/)).toBeVisible();
	await search.fill('Mana Max por Feitico');
	await expect(
		guide.getByText('Mana, Limite e Amplificação', { exact: true }),
	).toBeVisible();
	await search.fill('1d6!');
	await expect(guide.getByText(/Em 1d6!,/)).toBeVisible();
	await search.fill('ganhar xp ou seguir o destino');
	const sessionXp = guide.locator('.guide-rule').filter({
		has: page.getByRole('heading', { name: 'XP da Sessão' }),
	});
	await expect(sessionXp.getByRole('listitem')).toHaveCount(6);
	await search.fill('zzzz-sem-regra');
	await expect(guide.getByRole('status')).toHaveText(
		'Nenhuma regra encontrada.',
	);
	const clear = guide.getByRole('button', { name: 'Limpar busca' });
	await clear.focus();
	await page.keyboard.press('Enter');
	await expect(search).toHaveValue('');
	await expect(search).toBeFocused();
	await expect(ruleHeadings).toHaveCount(12);

	await search.fill('Fadiga');
	await switchNavigationLanguage(page);
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await expect(
		guide.getByRole('heading', { name: 'Player Guide' }),
	).toBeVisible();
	await openNavigation(page);
	await page.getByRole('link', { name: 'About', exact: true }).click();
	await expect(about.getByRole('heading', { name: 'About Vagabond Codex' })).toBeVisible();
	await expect(about).toContainText('pulp fantasy tabletop RPG');
	await openNavigation(page);
	await page.getByRole('link', { name: 'Player Guide' }).click();
	await expect(guide).toHaveAttribute('lang', 'en');
	const englishSearch = guide.getByRole('searchbox', {
		name: 'Search rules',
	});
	await expect(englishSearch).toHaveValue('Fadiga');
	await expect(
		guide.getByText('Rest, Breather And Fatigue', { exact: true }),
	).toBeVisible();
	await englishSearch.fill('Casting Trinkets');
	await expect(guide.getByText(/Cast with both hands free/)).toBeVisible();
	await englishSearch.fill('velocidade base');
	await expect(guide.getByRole('table', { name: 'Base Speed' }).getByRole('cell'))
		.toHaveText(['25 ft', '5', '30 ft', '6', '35 ft', '7']);
	await englishSearch.fill('no-such-rule');
	await expect(guide.getByRole('status')).toHaveText('No rules found.');
	await guide.getByRole('button', { name: 'Clear search' }).click();
	await expect(
		guide.getByRole('combobox', { name: 'Jump to category' }),
	).toBeVisible();
	await openNavigation(page);
	await page.getByRole('link', { name: 'Sheet', exact: true }).click();
	await expect(page.getByRole('main')).toBeFocused();
	await expect(
		page.getByRole('heading', { name: 'Hazel', exact: true }),
	).toBeVisible();
	await expectSheetExport(page);
	await switchNavigationLanguage(page, 'pt');
	await expect(page.locator('.character-heading-play')).toBeVisible();
	expect(await exportFile()).toBe(before);
});
