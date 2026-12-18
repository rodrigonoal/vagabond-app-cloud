import { expectChoice, selectChoice, withSelectionOptions } from './selection'
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { buyCreationItem as buy, catalogEntry, catalogTrigger, chooseCatalog, inspectCatalogEntry, openCatalog, openCreationShop, reasonTraining, shopItem } from './catalog';
import { downloadCharacter, openSheetFiles } from './export';
import { buyer } from '../fixtures/purchases';
import { switchNavigationLanguage } from './account-navigation';

async function expectExportAvailability(page: Page, enabled: boolean) {
	const files = await openSheetFiles(page);
	const exportButton = files.getByRole('button', { name: 'Exportar ficha', exact: true });
	if (enabled) await expect(exportButton).toBeEnabled();
	else await expect(exportButton).toBeDisabled();
	await files.getByRole('button', { name: 'Fechar' }).click();
}

const normal = {
	might: 4,
	dexterity: 6,
	awareness: 6,
	reason: 3,
	presence: 3,
	luck: 4,
};
const higherReason = { ...normal, reason: 4, luck: 3 };
const portugueseSkills = [
	'Armas Brancas', 'Briga', 'Acuidade', 'Furtividade', 'Atuação', 'Influência', 'Liderança',
	'Detecção', 'Misticismo', 'Pontaria', 'Sobrevivência', 'Arcanismo', 'Medicina', 'Ofício',
];

async function base(
	page: Page,
	ancestry: string,
	heroClass: string,
	{
		scores = normal,
		element,
	}: { scores?: typeof normal; element?: string } = {},
) {
	await chooseCatalog(page, 'ancestry', ancestry);
	if (element) await selectChoice(page.locator('#resistance'), element);
	await chooseCatalog(page, 'heroClass', heroClass);
	await selectChoice(page.locator('#array'), '2');
	for (const [stat, score] of Object.entries(scores))
		await selectChoice(page.locator(`#${stat}`), String(score));
}

async function training(page: Page, ...skills: string[]) {
	for (const skill of skills)
		await reasonTraining(page, skill).check();
}

async function pick(page: Page, picker: string, id: string) {
	await chooseCatalog(page, picker, id);
	await expect(page.locator(`#${picker}`)).toHaveAttribute(
		'data-selected-id',
		id,
	);
}

async function exportData(page: Page) {
	const download = await downloadCharacter(page);
	const path = await download.path();
	if (!path) throw new Error('Arquivo exportado não encontrado');
	return {
		data: JSON.parse(await readFile(path, 'utf8')),
		filename: download.suggestedFilename(),
	};
}

async function fit(page: Page) {
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= window.innerWidth,
		),
	).toBe(true);
}

test.beforeEach(async ({ page }) => {
	await page.goto('/');
});

const equip = (page: Page, item: string, hand?: 'esquerda' | 'direita') => page.getByRole('checkbox', {
	name: `Equipar · ${item}${hand ? ` · Mão ${hand}` : ''}`, exact: true,
});

test('ordena classes e pacotes pelo nome exibido e identifica o pacote Básico nos dois idiomas', async ({ page }) => {
	for (const [locale, basic] of [['pt-BR', 'Básico'], ['en', 'Basic']]) {
		if (locale === 'en') await page.getByRole('button', { name: 'EN — English' }).click();
		for (const id of ['heroClass', 'pack']) {
			const menu = await openCatalog(page, id);
			const options = menu.locator('[data-choice-id]');
			const names = await options.getByRole('heading', { level: 2 }).allTextContents();
			expect(names.length).toBeGreaterThan(1);
			if (id === 'pack') {
				await expect(catalogEntry(menu, 'basic').getByRole('heading')).toHaveText(basic);
			}
			expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, locale)));
			await page.keyboard.press('Escape');
			await expect(menu).toBeHidden();
		}
	}
});

test('começa com o pacote Básico e guarda a escolha de não usar pacote', async ({ page }) => {
	const pack = catalogTrigger(page, 'pack');
	const backpack = page.getByRole('checkbox', { name: 'Equipar · Mochila', exact: true });
	await expect(pack.getByText('Básico', { exact: true })).toBeVisible();
	await expect(backpack).toBeChecked();
	await expect(page.locator('#balance')).toHaveText('2 o 85 p');

	await chooseCatalog(page, 'pack', '');
	await expect(pack).toContainText('Escolher pacote inicial');
	await expect(backpack).toHaveCount(0);
	await expect(page.locator('#balance')).toHaveText('3 o');
	await page.reload();
	await expect(pack).toContainText('Escolher pacote inicial');
	await expect(backpack).toHaveCount(0);
});

test('compra e equipa um Foco no pacote Artista e permite tocar o alaúde com as duas mãos', async ({ page }) => {
	await base(page, 'dwarf', 'wizard');
	await pick(page, 'pack', 'knight');
	const buyFocus = page.getByRole('button', { name: 'Comprar Foco por 50 p', exact: true });
	await expect(buyFocus).toHaveCount(0);

	await pick(page, 'pack', 'entertainer');
	const balance = page.locator('#balance');
	const sword = equip(page, 'Espada Curta', 'direita');
	const focus = equip(page, 'Foco', 'esquerda');
	const luteLeft = equip(page, 'Alaúde', 'esquerda');
	const luteRight = equip(page, 'Alaúde', 'direita');
	await expect(balance).toHaveText('61 p');
	await expect(sword).toBeChecked();
	await expect(luteLeft).not.toBeChecked();
	await expect(luteRight).not.toBeChecked();
	const blocked = page.getByRole('button', { name: 'Conjuração bloqueada' });
	await expect(blocked).toBeVisible();
	const viewport = page.viewportSize()!;
	for (const size of [viewport, { width: 390, height: 844 }]) {
		await page.setViewportSize(size);
		await expect(buyFocus).toHaveCSS('font-size', await blocked.evaluate((element) => getComputedStyle(element).fontSize));
		await expect.poll(async () => {
			const [alert, button] = await Promise.all([blocked.boundingBox(), buyFocus.boundingBox()]);
			return !!alert && !!button && button.x >= alert.x + alert.width
				&& Math.abs(button.y + button.height / 2 - alert.y - alert.height / 2) <= 2;
		}).toBe(true);
	}
	await page.setViewportSize(viewport);
	await buyFocus.click();

	await expect(focus).toBeChecked();
	await expect(sword).toBeChecked();
	await expect(balance).toHaveText('11 p');
	await expect(page.locator('#held-focus')).toHaveCount(0);
	await expect(buyFocus).toHaveCount(0);
	await page.reload();
	await expect(focus).toBeChecked();
	await expect(sword).toBeChecked();
	await expect(balance).toHaveText('11 p');

	await luteRight.check();
	await expect(luteLeft).toBeChecked();
	await expect(luteRight).toBeChecked();
	await expect(sword).not.toBeChecked();
	await expect(focus).not.toBeChecked();
	await expect(buyFocus).toHaveCount(0);
});

test('mantém o mesmo espaçamento entre as habilidades fixas na criação', async ({ page }) => {
	await chooseCatalog(page, 'ancestry', 'kobold');
	await chooseCatalog(page, 'heroClass', 'revelator');
	const rows = page.locator('#habilidades .text-blocks > details');
	await expect(rows.locator('summary .marked-title > span:first-child')).toHaveText([
		'Armadilheiro', 'Instinto de Matilha', 'Noturno', 'Magia do Juramento', 'Aura Sagrada', 'Mago de Batalha',
	]);
	for (const width of [1280, 390]) {
		await page.setViewportSize({ width, height: 844 });
		const gaps = await rows.evaluateAll((elements) => elements.slice(1).map((row, index) =>
			row.getBoundingClientRect().top - elements[index].getBoundingClientRect().bottom));
		expect(Math.min(...gaps)).toBeGreaterThan(0);
		expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(1);
	}
});

test('edita treinos de Razão pela tabela sem alterar os concedidos', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	const fill = page.getByRole('button', { name: 'Preencher treinos livres' });
	await expect(fill).toBeDisabled();
	await expect(page.getByText('Escolha a classe e complete os atributos.', { exact: true })).toHaveCount(0);
	await base(page, 'kobold', 'revelator');
	const tables = page.locator('#skill-training-table');
	const count = page.locator('#skill-training-count');
	const filledSlots = count.locator('svg[fill="currentColor"]');
	const spentSlots = count.locator('svg[fill="none"]');
	const freeTrainingColor = 'rgb(56, 118, 139)';
	const grantedTrainingColor = 'rgb(152, 118, 53)';
	const detect = reasonTraining(page, 'detect');
	const medicine = reasonTraining(page, 'medicine');
	const brawl = reasonTraining(page, 'brawl');
	await expect(tables.locator('thead').first().getByRole('columnheader')).toHaveText(['Perícia', 'Efetiva']);
	await expect(tables.locator('thead').first()).toHaveCSS('clip-path', 'none');
	await expect(tables.locator('thead').last()).toHaveCSS('clip-path', 'inset(50%)');
	await expect(count).toHaveText('0/2 Treinamentos escolhidos');
	await expect(filledSlots).toHaveCount(2);
	await expect(filledSlots.first()).toHaveCSS('fill', freeTrainingColor);
	await expect(spentSlots).toHaveCount(0);
	for (const skill of ['melee', 'craft', 'leadership']) {
		await expect(reasonTraining(page, skill)).toBeChecked();
		await expect(reasonTraining(page, skill)).toBeDisabled();
		const star = tables.locator(`input[value="${skill}"] + svg`);
		await expect(star).toHaveCSS('fill', grantedTrainingColor);
		await expect(star).toHaveCSS('stroke', grantedTrainingColor);
	}
	const rows = tables.locator('tbody tr');
	const names = rows.locator('.skill-training-option strong');
	await expect(names).toHaveText(portugueseSkills);

	await detect.focus();
	await detect.press('Space');
	await expect(detect).toBeChecked();
	await expect(count).toHaveText('1/2 Treinamentos escolhidos');
	await expect(filledSlots).toHaveCount(1);
	await expect(spentSlots).toHaveCount(1);
	await expect(count.locator('svg').first()).toHaveAttribute('fill', 'none');
	await expect(spentSlots.first()).toHaveCSS('stroke', freeTrainingColor);
	await expect(names).toHaveText(portugueseSkills);
	const detectRow = rows.filter({ has: page.locator('input[value="detect"]') });
	const brawlRow = rows.filter({ has: page.locator('input[value="brawl"]') });
	await expect(detectRow.getByRole('cell').first().locator('svg')).toHaveCSS('fill', freeTrainingColor);
	await expect(brawlRow.getByRole('cell').first().locator('svg')).toHaveAttribute('fill', 'none');
	await expect(detectRow.getByRole('cell').last()).toHaveText('8');
	await expect(brawlRow.getByRole('cell').last()).toHaveText('16');
	const detectHelp = detectRow.getByText('Detecção', { exact: true });
	const tooltip = page.getByRole('tooltip');
	await expect(detectHelp).toHaveCSS('text-decoration-line', 'none');
	await detectHelp.hover();
	await expect(tooltip).toContainText('Atributo: Percepção · Treinamento: Escolha de Razão');
	await count.hover();
	await expect(tooltip).toHaveCount(0);
	await reasonTraining(page, 'influence').press('Tab');
	await expect(detect).toBeFocused();
	await expect(tooltip.filter({ hasText: 'Perceber perigos e evitar ser surpreendido.' })).toBeVisible();
	await detect.press('Escape');
	await expect(tooltip).toHaveCount(0);
	await tables.getByText('Medicina', { exact: true }).click();
	await expect(medicine).toBeChecked();
	await expect(count).toHaveText('2/2 Treinamentos escolhidos');
	await expect(filledSlots).toHaveCount(0);
	await expect(spentSlots).toHaveCount(2);
	await expect(brawl).toBeDisabled();
	await expect(fill).toBeDisabled();
	await expect(page.locator('#training-suggestion-status')).toHaveCount(0);
	await count.hover();
	await expect(tooltip).toHaveCount(0);
	await detectHelp.click();
	await expect(detect).not.toBeChecked();
	await expect(fill).toBeEnabled();
	await expect(filledSlots).toHaveCount(1);
	await brawl.check();
	await page.reload();
	await expect(count).toHaveText('2/2 Treinamentos escolhidos');
	await expect(spentSlots).toHaveCount(2);
	await expect(brawl).toBeChecked();
	await expect(medicine).toBeChecked();
	await expect(detect).not.toBeChecked();
	await fit(page);
});

test('limpa os treinos de Razão e de ancestralidade livre, inclusive escolhas sem vaga', async ({ page }) => {
	await page.evaluate((choices) => {
		localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }));
	}, { ...buyer, ancestry: 'human', heroClass: 'jester', resistance: '', base: higherReason,
		potential: 'dexterity', ancestryTraining: 'brawl', classTrainings: { 0: 'craft' },
		trainings: { 0: 'detect', 1: 'arcana', 2: 'ranged' } });
	await page.reload();
	const clear = page.getByRole('button', { name: 'Limpar treinos livres' });
	const invalid = page.getByRole('button', { name: /Retirar treino sem vaga/ });
	await expect(invalid).toBeVisible();

	await clear.click();
	await expect(invalid).toHaveCount(0);
	await expect(clear).toBeDisabled();
	await expect(page.locator('#skill-training-count svg[fill="currentColor"]')).toHaveCount(5);
	await page.reload();
	await expect(page.locator('#skill-training-count')).toHaveText('0/5 Treinamentos escolhidos');
	for (const skill of ['detect', 'arcana', 'ranged', 'brawl', 'craft']) {
		await expect(reasonTraining(page, skill)).not.toBeChecked();
		await expect(reasonTraining(page, skill)).toBeEnabled();
	}
	for (const skill of ['finesse']) {
		await expect(reasonTraining(page, skill)).toBeChecked();
		await expect(reasonTraining(page, skill)).toBeDisabled();
	}

	const brawl = reasonTraining(page, 'brawl');
	await brawl.check();
	await expect(clear).toBeEnabled();
	await clear.click();
	await expect(brawl).not.toBeChecked();
	await expect(clear).toBeDisabled();
});

test('gasta a estrela livre de ancestralidade na tabela mesmo com a Razão cheia', async ({ page }) => {
	await base(page, 'elf', 'revelator');
	const budget = page.locator('#skill-training-count');
	const stars = budget.locator('svg');
	const table = page.locator('#skill-training-table');
	const ancestrySelect = page.getByRole('combobox', { name: 'Treinamento de ancestralidade' });
	const medicine = reasonTraining(page, 'medicine');

	await expect(ancestrySelect).toHaveCount(0);
	await expect(budget).toHaveText('0/3 Treinamentos escolhidos');
	await training(page, 'medicine', 'brawl', 'craft');
	await medicine.uncheck();
	await expect(budget).toHaveText('2/3 Treinamentos escolhidos');
	await expect(budget.locator('svg[fill="currentColor"]')).toHaveCount(1);
	await expect(stars.last()).toHaveAttribute('fill', 'currentColor');
	await expect(reasonTraining(page, 'detect')).toBeChecked();
	await expect(reasonTraining(page, 'detect')).toBeDisabled();

	const summary = page.locator('.editor-summary');
	const pending = summary.getByRole('link', { name: /perícia disponível para o treino de ancestralidade/ });
	if (!(await pending.isVisible())) await summary.getByText('Outras pendências', { exact: true }).click();
	await expect(pending).toHaveAttribute('href', '#skill-training-table');
	await pending.click();
	await expect(table.locator('input:not(:disabled):not(:checked)').first()).toBeFocused();

	await medicine.check();
	await expect(budget).toHaveText('3/3 Treinamentos escolhidos');
	await expect(reasonTraining(page, 'survival')).toBeDisabled();
	await page.reload();
	await expect(medicine).toBeChecked();
	await expect(medicine).toBeEnabled();
	await medicine.uncheck();
	await expect(medicine).not.toBeChecked();
	await expect(reasonTraining(page, 'brawl')).toBeChecked();
	await expect(reasonTraining(page, 'craft')).toBeChecked();
	await expect(budget).toHaveText('2/3 Treinamentos escolhidos');

	await page.getByRole('button', { name: 'Limpar treinos livres' }).click();
	await chooseCatalog(page, 'ancestry', 'centaur');
	await expect(ancestrySelect).toBeVisible();
	await expect(budget).toHaveText('0/2 Treinamentos escolhidos');
	await expect(stars).toHaveCount(2);
	await selectChoice(ancestrySelect, 'medicine');
	await expect(medicine).toBeChecked();
	const clear = page.getByRole('button', { name: 'Limpar treinos livres' });
	await expect(clear).toBeEnabled();
	await clear.click();
	await expectChoice(ancestrySelect, '');
	await expect(medicine).not.toBeChecked();
	await expect(clear).toBeDisabled();
	await page.reload();
	await expectChoice(ancestrySelect, '');
	for (const width of [1440, 390]) {
		await page.setViewportSize({ width, height: 900 });
		const grid = (await table.boundingBox())!;
		const select = (await ancestrySelect.boundingBox())!;
		expect(select.y).toBeGreaterThan(grid.y + grid.height);
		expect(Math.abs(select.width - grid.width)).toBeLessThan(1);
	}
});

test('Humano escolhe o quarto treino pela tabela com as três vagas de Razão preenchidas', async ({ page }) => {
	await page.evaluate((choices) => {
		localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }));
	}, { ...buyer, ancestry: 'human', heroClass: 'fighter', resistance: '', base: higherReason,
		potential: 'reason', ancestryTraining: '', trainings: { 0: 'survival', 1: 'arcana', 2: 'medicine' } });
	await page.reload();

	const budget = page.locator('#skill-training-count');
	const influence = reasonTraining(page, 'influence');
	await expect(page.getByRole('combobox', { name: 'Treinamento de ancestralidade' })).toHaveCount(0);
	await expect(budget).toHaveText('3/4 Treinamentos escolhidos');
	await expect(reasonTraining(page, 'melee')).toBeDisabled();
	await influence.check();
	await expect(budget).toHaveText('4/4 Treinamentos escolhidos');
	await page.reload();
	await expect(influence).toBeChecked();
	await influence.uncheck();
	await expect(budget).toHaveText('3/4 Treinamentos escolhidos');
});

test('agrupa as perícias por atributo e ordena pelo idioma em Jogar e Editar', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.addInitScript((choices) => {
		localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }));
	}, { ...buyer, tracking: { hp: 4, luck: 4 } });
	await page.reload();
	const playSection = page.locator('#pericias-jogo');
	const playList = playSection.locator('.play-skill-list');
	const playNames = playList.locator('.play-skill-help strong');
	const trainingTable = page.locator('#skill-training-table');
	const editNames = trainingTable.locator('.skill-training-option strong');
	const englishSkills = [
		'Brawl', 'Melee', 'Finesse', 'Sneak', 'Influence', 'Leadership', 'Performance',
		'Detect', 'Mysticism', 'Ranged', 'Survival', 'Arcana', 'Craft', 'Medicine',
	];

	await expect(playNames).toHaveText(portugueseSkills);
	await expect(playSection.getByRole('heading')).toHaveText(['Perícias']);
	await expect(playList.locator('details, summary')).toHaveCount(0);
	const playRows = playList.locator(':scope > li');
	const playBoxes = await Promise.all((await playRows.all()).map(async (row) => (await row.boundingBox())!));
	expect(playBoxes.slice(0, 7).map(({ x }) => x)).toEqual(Array(7).fill(playBoxes[0].x));
	expect(playBoxes.slice(7).map(({ x }) => x)).toEqual(Array(7).fill(playBoxes[7].x));
	expect(playBoxes[7].x).toBeGreaterThan(playBoxes[0].x);
	expect(playBoxes[7].y).toBeCloseTo(playBoxes[0].y);
	const tooltip = page.getByRole('tooltip');
	const ranged = playList.getByRole('button', { name: /Pontaria/ });
	await page.clock.install();
	await ranged.hover();
	await page.clock.runFor(450);
	await expect(tooltip).toHaveCount(0);
	await ranged.click();
	await expect(tooltip.locator('strong')).toHaveText(['Testes', 'Pontaria', 'Imediato', 'Desvantagem']);
	await expect(tooltip.getByRole('button')).toHaveCount(0);
	await page.getByRole('button', { name: 'EN — English' }).click();
	await expect(playNames).toHaveText(englishSkills);
	await page.getByRole('button', { name: 'Edit', exact: true }).click();
	await expect(editNames).toHaveText(englishSkills);
	await expect(trainingTable.locator('tbody th')).toHaveCount(0);
	await trainingTable.getByText('Finesse', { exact: true }).hover();
	await expect(tooltip.getByText('Attack with finesse weapons and use a standard shield. Also used to pick locks or pickpocket items of 1 slot or less.', { exact: true })).toBeVisible();
	await trainingTable.getByText('Melee', { exact: true }).hover();
	await expect(tooltip.getByText('Attack with melee weapons and use shields.', { exact: true })).toBeVisible();
	await page.getByRole('button', { name: 'PT — Português' }).click();
	await expect(editNames).toHaveText(portugueseSkills);
	await trainingTable.getByText('Acuidade', { exact: true }).hover();
	await expect(tooltip.getByText('Atacar com armas de Acuidade e utilizar o escudo comum. Também serve para furtar itens de até 1 espaço e abrir fechaduras.', { exact: true })).toBeVisible();
	await trainingTable.getByText('Armas Brancas', { exact: true }).hover();
	await expect(tooltip.getByText('Atacar com armas brancas e usar escudos.', { exact: true })).toBeVisible();

	const nameCells = trainingTable.locator('.skill-training-option');
	const first = nameCells.first();
	const secondHalf = nameCells.nth(7);
	for (const column of await trainingTable.getByRole('table').all())
		await expect(column.locator('tbody tr')).toHaveCount(7);
	const left = (await first.boundingBox())!;
	const right = (await secondHalf.boundingBox())!;
	expect(right.x).toBeGreaterThan(left.x + left.width);
	expect(right.y).toBeCloseTo(left.y);
	await page.setViewportSize({ width: 390, height: 844 });
	const top = (await first.boundingBox())!;
	const bottom = (await secondHalf.boundingBox())!;
	expect(bottom.x).toBeCloseTo(top.x);
	expect(bottom.y).toBeGreaterThan(top.y + top.height);
	await page.getByRole('button', { name: 'Jogar', exact: true }).click();
	await playSection.getByText('Todas as perícias', { exact: true }).click();
	await expect(playNames).toHaveText(portugueseSkills);
	const firstMobilePlayRow = (await playRows.first().boundingBox())!;
	const eighthMobilePlayRow = (await playRows.nth(7).boundingBox())!;
	expect(eighthMobilePlayRow.x).toBeCloseTo(firstMobilePlayRow.x);
	expect(eighthMobilePlayRow.y).toBeGreaterThan(firstMobilePlayRow.y);
	await fit(page);
});

test('avisa quando a Conjuração exige trocar o equipamento em mãos', async ({
	page,
}) => {
	await base(page, 'draken', 'wizard', { element: 'fire' });
	await training(page, 'detect', 'survival');
	await pick(page, 'perk-initial', 'resourceful');
	for (const [index, spell] of ['burn', 'ward', 'sleep', 'light'].entries())
		await pick(page, `spell-class-${index + 1}`, spell);
	await pick(page, 'pack', 'basic');
	const casting = page.locator('#casting-equipment');
	const dagger = equip(page, 'Adaga', 'esquerda');
	const focus = equip(page, 'Foco', 'direita');
	const status = casting.getByRole('status');
	const combat = page.locator('#combate');
	const blocked = status.getByRole('button', { name: 'Conjuração bloqueada' });
	const warningText = 'Para Conjurar, libere as duas mãos ou segure um Foco válido.';
	await expect(status).toContainText('As duas mãos estão livres');
	await buy(page, 'dagger', 'adaga');
	await expect(dagger).not.toBeChecked();
	await dagger.check();
	await expect(blocked).toBeVisible();
	const pack = catalogTrigger(page, 'pack');
	const firstItem = page.locator('#wielding .inventory-item-row > details > summary').first();
	const position = async () => {
		const [above, warning, below] = await Promise.all([pack.boundingBox(), blocked.boundingBox(), firstItem.boundingBox()]);
		return !!above && !!warning && !!below && above.y + above.height <= warning.y && warning.y + warning.height <= below.y;
	};
	await expect.poll(position).toBe(true);
	const viewport = page.viewportSize()!;
	await page.setViewportSize({ width: 390, height: 844 });
	await expect.poll(position).toBe(true);
	await page.setViewportSize(viewport);
	await expect(combat.getByRole('status')).toHaveCount(0);
	await expect(page.getByText(warningText, { exact: true })).toHaveCount(0);
	await blocked.focus();
	await expect(page.getByRole('tooltip')).toHaveText(warningText);
	await page.keyboard.press('Escape');
	await expect(page.getByRole('tooltip')).toHaveCount(0);
	await buy(page, 'trinket', 'foco');
	await expect(blocked).toBeVisible();
	await expect(focus).not.toBeChecked();
	await expectExportAvailability(page, true);
	await focus.check();
	await expect(status).toHaveCount(0);
	await expect(combat).toContainText('2/2 mãos · 1/3 espaços');
	await expect(combat.getByRole('status')).toHaveCount(0);
	const { data } = await exportData(page);
	expect(data.escolhas.focoEmpunhado).toBe('trinket');
	expect(data.combate.maosOcupadas).toBe(2);

	const item = page.locator('#buy-trinket');
	await item.locator(':scope > summary > strong').click();
	await expect(item.getByRole('spinbutton', { name: 'Quantidade deixada fora da carga' })).toHaveCount(0);
	await item.getByRole('button', { name: 'Remover uma unidade comprada' }).click();
	await expect(focus).toHaveCount(0);
	await expect(dagger).toBeChecked();
	await expect(blocked).toBeVisible();
	await pick(page, 'perk-initial', 'athame');
	await expect(blocked).toBeVisible();
	await selectChoice(casting
		.getByRole('combobox', { name: 'Adaga designada no ritual' }), 'dagger|1');
	await expect(status).toHaveCount(0);
	await expect(combat).toContainText('1/2 mãos · 1/3 espaços');
});

test('variante metálica e uso alquímico de um personagem sem fórmulas', async ({
	page,
}) => {
	await base(page, 'draken', 'vanguard', { element: 'acid' });
	await training(page, 'detect', 'survival');
	await pick(page, 'perk-initial', 'pack-mule');
	const shop = await openCreationShop(page);
	const club = shopItem(shop, 'club');
	await club.getByRole('button', { expanded: false }).click();
	await selectChoice(club.getByRole('combobox', { name: 'Metal', exact: true }), 'adamant');
	const submit = club.getByRole('button', { name: /^Comprar/ });
	await expect(submit).toBeDisabled();
	const approval = shop.getByRole('combobox', {
		name: 'Variante metálica · decisão da mesa',
	});
	await selectChoice(approval, 'confirmed');
	await expect(submit).toBeEnabled();
	await submit.click();
	await shop.getByRole('button', { name: 'Concluir' }).click();
	await page.locator('.inventory-item-row').filter({ has: page.locator('#buy-club\\@adamant') }).getByRole('checkbox', { name: /Mão esquerda$/ }).check();
	await buy(page, 'acid-basic');
	const alchemyUse = page.getByText('Usar itens alquímicos', { exact: true });
	await alchemyUse.click();
	await expect(
		alchemyUse
			.locator('..')
			.getByText(/use o perfil do Frasco de vidro/i),
	).toBeVisible();
	const { data } = await exportData(page);
	expect(data.inventario.riqueza.cobre).toBe(13500);
	expect(data.combate.ataques[1]).toMatchObject({ damage: 'd4 + 1' });
	expect(data.inventario.regrasDeUsoAlquimico).toBeTruthy();
	expect(data.decisoesDaMesa).toContainEqual(
		expect.stringContaining('Clava em adamante'),
	);
});

test('Segredo arcano e concessão obrigatória preservam as duas formas de Conjuração', async ({
	page,
}) => {
	await base(page, 'draken', 'druid', { element: 'cold' });
	await training(page, 'detect', 'brawl');
	await pick(page, 'perk-initial', 'magical-secret');
	await pick(page, 'perk-spell-initial', 'polymorph');
	await pick(page, 'spell-class-1', 'ward');
	await expectExportAvailability(page, false);
	await selectChoice(page.locator('#spell-overlap'), 'class-replacement');
	await pick(page, 'spell-class-replacement', 'burn');
	const { data } = await exportData(page);
	expect(data.magia.feiticos.map(({ id }: { id: string }) => id)).toEqual([
		'polymorph',
		'ward',
		'burn',
	]);
	expect(
		data.magia.feiticos[0].conjuracoes.map(({ id }: { id: string }) => id),
	).toEqual(['survival', 'arcana', 'influence', 'mysticism']);
});

test('Hazel no desktop, compra pesquisável, armadura, armas e download', async ({
	page,
}) => {
	await expect(page.getByPlaceholder('Novo personagem')).toBeVisible();
	await expectExportAvailability(page, false);
	await fit(page);
	await page.screenshot({ path: 'test-results-art/desktop-initial.png' });
	await base(page, 'dwarf', 'rogue');
	await page.getByLabel('Nome do personagem').fill('Hazel');
	await training(page, 'detect', 'survival');
	await pick(page, 'perk-initial', 'ambusher');
	await buy(page, 'light-armor', 'armadura leve');
	await buy(page, 'dagger', 'adaga');
	await buy(page, 'shortbow');
	await buy(page, 'quiver');
	await equip(page, 'Armadura Leve').check();
	await equip(page, 'Adaga', 'esquerda').check();
	const attackTable = page.getByRole('table', {
		name: 'Ataques disponíveis',
	});
	const dagger = attackTable
		.getByRole('row')
		.filter({
			has: page.getByRole('rowheader', { name: /^Adaga\b/ }),
		});
	await expect(dagger).toContainText('Acuidade 8');
	await expect(dagger).not.toContainText('Armas Brancas');
	await expect(dagger.locator('.attack-maneuver')).toContainText('Arremesso');
	await expect(dagger.locator('.attack-maneuver')).toContainText('Acuidade 8');
	const unarmed = attackTable
		.getByRole('row')
		.filter({ hasText: 'Desarmado' });
	await expect(unarmed).toContainText('Agarrar');
	await expect(unarmed).not.toContainText('Briga');
	await equip(page, 'Arco Curto', 'esquerda').check();
	await expect(equip(page, 'Arco Curto', 'direita')).toBeChecked();
	await expect(equip(page, 'Adaga', 'esquerda')).not.toBeChecked();
	const { data, filename } = await exportData(page);
	expect(filename).toBe('hazel-vagabond.json');
	expect(data.recursos.pv).toEqual({ atual: 5, maximo: 5 });
	expect(
		data.salvaguardas.map(
			({ difficulty }: { difficulty: number }) => difficulty,
		),
	).toEqual([12, 9, 14]);
	expect(data.pericias).toHaveLength(14);
	expect(data.inventario.riqueza.cobre).toBe(17500);
	expect(data.combate.ataques).toHaveLength(1);
	expect(
		data.habilidades.talentos.map(({ id }: { id: string }) => id),
	).toEqual(
		expect.arrayContaining([
			'tough',
			'ambusher',
			'infravision',
			'resourceful',
		]),
	);
	expect(JSON.stringify(data)).not.toContain('"page"');
	await expect(unarmed).toHaveCount(0);
	await expect(
		attackTable.getByRole('row').filter({ hasText: 'Arco curto' }),
	).toContainText('19+');
	const reflex = page.getByRole('button', { name: 'Reflexo 9' });
	await reflex.hover();
	const tooltip = page.getByRole('tooltip', { name: /Evite ataques|Resista a venenos/ });
	await expect(tooltip).toContainText('Penalidade da armadura +1');
	await expect(tooltip).not.toContainText('Dificuldade base');
	await tooltip.hover();
	await expect(tooltip).toBeVisible();
	await page.mouse.move(0, 0);
	await expect(tooltip).toHaveCount(0);
	const endure = page.getByRole('button', { name: 'Fortitude 12' });
	await endure.focus();
	await expect(tooltip).toContainText('Resista a venenos');
	await page.keyboard.press('Escape');
	await expect(tooltip).toHaveCount(0);
	await expect(endure).toBeFocused();
	await fit(page);
	await page.evaluate(() => window.scrollTo(0, 0));
	await page.screenshot({ path: 'test-results-art/desktop-final.png', fullPage: true });
});

test('Humano ganha duas escolhas de talento e recálculo de Razão', async ({
	page,
}) => {
	await base(page, 'human', 'barbarian', { scores: higherReason });
	await selectChoice(page.locator('#potential'), 'reason');
	await training(page, 'brawl', 'detect', 'arcana', 'ranged');
	await pick(page, 'perk-initial', 'pack-mule');
	await pick(page, 'perk-ancestry', 'new-training');
	await selectChoice(page.locator('#variant-ancestry'), 'craft');
	const { data } = await exportData(page);
	expect(
		data.atributos.find(({ id }: { id: string }) => id === 'reason').value,
	).toBe(5);
	await expect(equip(page, 'Mochila')).toBeChecked();
	expect(data.inventario.espacos.maximo).toBe(16);
	expect(
		data.pericias.find(({ id }: { id: string }) => id === 'craft').trained,
	).toBe(true);
});

test('Elfo Guerreiro exporta em português e inglês preservando as decisões', async ({
	page,
}) => {
	await base(page, 'elf', 'fighter');
	await training(page, 'arcana', 'brawl', 'survival');
	await pick(page, 'perk-initial', 'pack-mule');
	await pick(page, 'perk-class-fighter', 'heavy-arms');
	await pick(page, 'spell-elf', 'ward');
	await selectChoice(page.locator('#elfSkill'), 'arcana');
	await pick(page, 'pack', 'conman');
	await expect(page.locator('#recursos')).not.toContainText('ferro frio');
	const pt = (await exportData(page)).data;
	expect(pt.recursos.mana).toBeNull();
	expect(pt.magia.feiticos[0].conjuracoes[0]).toMatchObject({
		id: 'arcana',
		difficulty: 14,
		discount: 1,
	});
	await page
		.getByRole('button', { name: 'EN — English', exact: true })
		.click();
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await expect(page.getByRole('heading', { name: 'Identity' })).toBeVisible();
	await expect(
		catalogTrigger(page, 'ancestry'),
	).toHaveText('Elf');
	const en = (await exportData(page)).data;
	expect(en.idioma).toBe('en');
	expect(en.identidade.ancestralidade.nome).toBe('Elf');
	expect(en.magia.feiticos[0].name).toBe('Ward');
	expect(en.escolhas).toEqual(pt.escolhas);
	await page
		.getByRole('button', { name: 'PT — Português', exact: true })
		.click();
	await expect(
		page.getByRole('heading', { name: 'Identidade' }),
	).toBeVisible();
	await pick(page, 'pack', 'charlatan');
	const updated = (await exportData(page)).data;
	expect(updated.inventario.riqueza.cobre).toBe(23400);
	expect(
		updated.inventario.itens.find(
			({ id }: { id: string }) => id === 'backpack',
		).quantidade,
	).toBe(1);
	await page.getByRole('button', { name: 'Jogar', exact: true }).click();
	await expect(page.locator('#resistencias-jogo')).not.toContainText('ferro frio');
});

test.describe('Ficha com toque', () => {
	test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

	test('Hobbit no celular veste armadura pesada com penalidade', async ({
		page,
	}) => {
		await fit(page);
		await page.screenshot({ path: 'test-results-art/mobile-initial.png' });
		await base(page, 'halfling', 'dancer');
		await training(page, 'arcana', 'detect');
		await pick(page, 'perk-initial', 'new-training');
		await selectChoice(page.locator('#variant-initial'), 'survival');
		await page.locator('.editor-summary-toggle > summary').tap();
		const movement = page.locator('.speed-grid');
		const combatSpeed = movement.locator('strong').nth(0);
		const crawl = movement.locator('strong').nth(1);
		const travel = movement.locator('strong').nth(2);
		await expect(movement.locator('dt')).toHaveText([
			'Combate',
			'Exploração',
			'Viagem',
		]);
		await expect(combatSpeed).toHaveText('16 m');
		await expect(crawl).toHaveText('42 m');
		await expect(movement.getByText('21 quadrados', { exact: true })).toBeVisible();
		await expect(travel).toHaveText('16 km');
		await page.getByRole('button', { name: 'Abrir menu' }).tap();
		await page.getByRole('button', { name: 'EN — English', exact: true }).click();
		await expect(travel).toHaveText('16 km');
		await page.getByRole('button', { name: 'PT — Português', exact: true }).click();
		await page.getByRole('button', { name: 'Fechar menu' }).tap();
		await buy(page, 'heavy-armor');
		await equip(page, 'Armadura Pesada').check();
		await expect(combatSpeed).toHaveText('0 m');
		await expect(page.locator('.speed-condition')).toHaveText('Contido');
		await expect(travel).toHaveText('0 km');
		const reflex = page.getByRole('button', { name: 'Reflexo 10' });
		await reflex.tap();
		const tooltip = page.getByRole('tooltip');
		await expect(tooltip).toBeInViewport({ ratio: 1 });
		await expect(tooltip).toContainText(
			'Penalidade da armadura +2',
		);
		await expect(tooltip).toContainText('Role dois d20');
		await fit(page);
		await reflex.tap();
		await expect(tooltip).toHaveCount(0);
		const { data } = await exportData(page);
		expect(data.recursos.condicoes[0].id).toBe('restrained');
		expect(data.recursos.armadura).toBe(3);
		expect(data.movimento.efetivoPes).toBe(0);
		expect(
			data.salvaguardas.find(({ id }: { id: string }) => id === 'reflex')
				.difficulty,
		).toBe(10);
		await fit(page);
		await page.evaluate(() => window.scrollTo(0, 0));
		await page.screenshot({
			path: 'test-results-art/mobile-final.png',
			fullPage: true,
		});
		await page.getByRole('button', { name: 'Jogar', exact: true }).click();
		await expect(combatSpeed).toHaveText('0 m');
		await expect(crawl).toBeVisible();
		await expect(travel).toHaveText('0 km');
		await switchNavigationLanguage(page);
		await expect(combatSpeed).toHaveText('0 ft');
		await expect(travel).toHaveText('0 km');
		await expect(movement.locator('dt')).toHaveText([
			'Combat',
			'Crawl',
			'Travel',
		]);
		await expect(crawl).toHaveText('0 ft');
		await expect(movement.locator('[data-scale="scene"]')).toContainText('0 squares');
		await fit(page);
	});
});

test('Draconato registra escamas, Resistência escolhida e o sopro de energia', async ({ page }) => {
	await base(page, 'draken', 'vanguard');
	await training(page, 'detect', 'arcana');
	const perk = page.locator('#perk-initial');
	await expect(catalogTrigger(page, 'perk-initial')).toBeVisible();
	await expect(perk).toHaveAttribute('data-selected-id', '');
	await pick(page, 'perk-initial', 'new-training');
	await selectChoice(page.locator('#variant-initial'), 'survival');
	const element = page.getByRole('combobox', { name: 'Elemento dracônico' });
	await withSelectionOptions(element, (options) => expect(options).toHaveText([
		'Selecione',
		'Ácido',
		'Frio',
		'Fogo',
		'Choque',
	]));
	await expectExportAvailability(page, false);
	await page
		.getByRole('link', { name: 'Escolha o elemento do Draconato.' })
		.click();
	await expect(element).toBeFocused();
	await selectChoice(element, 'shock');
	const breathRow = page
		.getByRole('row')
		.filter({ hasText: 'Sopro do dragão' });
	await expect(breathRow).toContainText('2d6!');
	await expect(breathRow).not.toContainText('Choque');
	await expect(breathRow).toContainText('Fortitude 12');
	await expect(breathRow).not.toContainText('Vontade');
	const { data } = await exportData(page);
	expect(data.identidade.ancestralidade).toMatchObject({
		id: 'draken',
		nome: 'Draconato (Choque)',
	});
	expect(data.recursos.armadura).toBe(1);
	expect(data.resistencias).toEqual(['Metade do dano de choque.']);
	expect(data.combate.ataqueNatural.text).toContain('2d6');
	expect(data.combate.ataqueNatural.text).toContain('cone de 15 pés');
	await selectChoice(element, 'fire');
	await expect(breathRow).not.toContainText('Fogo');
	const { data: fire } = await exportData(page);
	expect(fire.resistencias).toEqual(['Metade do dano de fogo.']);
	expect(fire.combate.ataqueNatural).toEqual(data.combate.ataqueNatural);
	await selectChoice(page.locator('#presence'), '');
	await selectChoice(page.locator('#might'), '3');
	await selectChoice(page.locator('#presence'), '4');
	await expect(breathRow).toContainText('Vontade 13');
	await expect(breathRow).not.toContainText('Fortitude');
	await page.getByRole('button', { name: 'Jogar', exact: true }).click();
	const playBreath = page
		.getByRole('listitem')
		.filter({
			has: page.getByRole('heading', { name: 'Sopro do dragão' }),
		});
	await expect(playBreath.locator('.play-attack-checks')).toHaveText('Vontade 13');
	await page
		.getByRole('button', { name: 'EN — English', exact: true })
		.click();
	const englishBreath = page
		.getByRole('listitem')
		.filter({ has: page.getByRole('heading', { name: 'Breath Attack' }) });
	await expect(englishBreath.locator('.play-attack-checks')).toHaveText('Will 13');
	await page
		.getByRole('button', { name: 'PT — Português', exact: true })
		.click();
	await page.getByRole('button', { name: 'Editar', exact: true }).click();
	await chooseCatalog(page, 'ancestry', 'orc');
	await expect(element).toHaveCount(0);
	await expect(
		page.getByRole('row').filter({ hasText: 'Sopro' }),
	).toHaveCount(0);
	await chooseCatalog(page, 'ancestry', 'draken');
	await expectChoice(element, '');
});

test('mostra o ataque mais fácil da adaga e prefere Armas Brancas no empate', async ({
	page,
}) => {
	await base(page, 'draken', 'vanguard', { element: 'fire' });
	await buy(page, 'dagger', 'adaga');
	await equip(page, 'Adaga', 'esquerda').check();
	const dagger = page
		.getByRole('row')
		.filter({
			has: page.getByRole('rowheader', { name: /^Adaga\b/ }),
		});
	await expect(dagger).toContainText('Armas Brancas 12');
	await expect(dagger).not.toContainText('Acuidade');

	await training(page, 'finesse');
	await expect(dagger).toContainText('Acuidade 8');
	await expect(dagger).not.toContainText('Treinada');
	await expect(dagger).not.toContainText('Armas Brancas');

	await selectChoice(page.locator('#luck'), '');
	await selectChoice(page.locator('#dexterity'), '4');
	await selectChoice(page.locator('#luck'), '6');
	await expect(dagger).toContainText('Armas Brancas 12');
	await expect(dagger).not.toContainText('Acuidade');
	await expect(dagger.locator('.attack-maneuver')).toContainText('Arremesso');
	await expect(dagger.locator('.attack-maneuver')).toContainText(
		'Armas Brancas 12',
	);
});

test('as vagas de Guerreiro e Bruxa não mostram avisos de pré-requisito no formulário', async ({
	page,
}) => {
	await base(page, 'human', 'fighter');
	const abilities = page.locator('#habilidades');
	await expect(catalogTrigger(page, 'perk-ancestry')).toBeVisible();
	await expect(abilities.getByText('Treinamento: Briga ou Acuidade ou Armas Brancas ou Pontaria', { exact: true })).toHaveCount(0);
	await expect(abilities.getByText('A vaga dispensa os demais pré-requisitos.')).toHaveCount(0);
	const fighterOptions = await openCatalog(page, 'perk-class-fighter');
	await expect(fighterOptions.locator('[data-choice-id="climber"]')).toHaveCount(0);
	await page.keyboard.press('Escape');

	await chooseCatalog(page, 'heroClass', 'witch');
	const slot = page.locator('#perk-class-witch');
	await expect(abilities.getByText('Treinamento: Misticismo', { exact: true })).toHaveCount(0);
	await expect(abilities.getByText('Os demais pré-requisitos da habilidade também se aplicam.')).toHaveCount(0);
	await expect(
		slot.getByRole('button', { name: /Consultar indisponíveis/ }),
	).toHaveCount(0);
	const options = await openCatalog(page, 'perk-class-witch');
	await expect(options.locator('[data-choice-id="climber"]')).toHaveCount(0);
	await options.locator('[data-choice-id="familiar"]').locator('.reference-card-choose').click();
	await expect(slot).toHaveAttribute('data-selected-id', 'familiar');
	const familiar = await inspectCatalogEntry(page, 'perk-class-witch', 'familiar');
	await expect(familiar.getByText(/Treino em Arcanismo ou Misticismo/).first()).toBeVisible();
});

test('a decisão da mesa continua acessível antes de selecionar Arma instantânea', async ({
	page,
}) => {
	await base(page, 'draken', 'wizard', { element: 'fire' });
	await pick(page, 'spell-class-1', 'aqua');
	const talents = await openCatalog(page, 'perk-initial');
	const instant = talents.locator('[data-choice-id="instant-weapon"]');
	await expect(instant).toBeVisible();
	await expect(instant).toHaveAttribute('data-unavailable', 'true');
	await expect(instant.locator('.reference-card-choose')).toHaveCount(0);
	await expect(instant).toContainText('Feitiço que crie objetos');
	await expect(instant).not.toContainText('Ainda indisponível para este personagem');
	const availability = await talents.locator('[data-choice-id]:not([data-choice-id=""])').evaluateAll(
		(options) => options.map((option) => option.getAttribute('data-unavailable') === 'true'),
	);
	expect(availability[0]).toBe(false);
	expect(availability.at(-1)).toBe(true);
	expect(availability).toEqual([...availability].sort());
	await page.keyboard.press('Escape');
	await page
		.getByText('Arma Instantânea · Decisão da Mesa', { exact: true })
		.click();
	await selectChoice(page.locator('#object-spell-aqua'), 'confirmed');
	const availableInstant = catalogEntry(await openCatalog(page, 'perk-initial'), 'instant-weapon');
	await expect(availableInstant.locator('.reference-card-choose')).toBeEnabled();
	await page.keyboard.press('Escape');
	await pick(page, 'perk-initial', 'instant-weapon');
});

test('Goblin Alquimista consulta um item caro e escolhe quatro fórmulas elegíveis', async ({
	page,
}) => {
	await base(page, 'goblin', 'alchemist');
	await training(page, 'detect', 'melee');
	await pick(page, 'perk-initial', 'new-training');
	await selectChoice(page.locator('#variant-initial'), 'survival');
	const formula = page.locator('#formula-0');
	await expect(catalogEntry(await openCatalog(page, 'formula-0'), 'acid-green-slime')).toHaveCount(0);
	await page.keyboard.press('Escape');
	await pick(page, 'formula-2', 'oil-basic');
	await expect(formula).toHaveAttribute('data-selected-id', '');
	await expect(catalogEntry(await openCatalog(page, 'formula-0'), 'oil-basic')).toHaveCount(0);
	await page.keyboard.press('Escape');
	await page.getByRole('link', { name: 'Consultar alquimia' }).click();
	await page
		.getByRole('searchbox', { name: 'Buscar itens alquímicos' })
		.fill('lodo verde');
	await page
		.getByRole('button', {
			name: 'Ler item alquímico Ácido de Lodo Verde',
			exact: true,
		})
		.click();
	await expect(
		page.getByRole('dialog', { name: 'Ácido de Lodo Verde' }),
	).toContainText('5 o');
	await page.keyboard.press('Escape');
	await page.goBack();
	await expect(page.locator('#formula-2')).toHaveAttribute('data-selected-id', 'oil-basic');
	await pick(page, 'formula-0', 'acid-basic');
	await pick(page, 'formula-1', 'acid-oxidizing');
	await pick(page, 'formula-3', 'oil-anointing');
	await expect(
		page
			.locator('#alquimia')
			.getByRole('img', { name: 'Destruição', exact: true }),
	).toHaveCount(3);
	const { data } = await exportData(page);
	expect(data.alquimia.formulas).toHaveLength(4);
	expect(data.escolhas.formulas).toEqual([
		'acid-basic',
		'acid-oxidizing',
		'oil-basic',
		'oil-anointing',
	]);
	expect(
		data.inventario.itens.map(({ id }: { id: string }) => id),
	).not.toContain('acid-basic');
	await page.getByRole('button', { name: 'Jogar', exact: true }).click();
	await page.locator('#alquimia-jogo').scrollIntoViewIfNeeded();
	await expect(page.locator('#alquimia-jogo')).toBeInViewport();
	const oil = (name: string) => page.locator('#alquimia-jogo summary').filter({ hasText: name });
	await expect(oil('Óleo Básico').getByRole('img', { name: 'Destruição', exact: true })).toBeVisible();
	await expect(oil('Óleo de Unção').getByRole('img', { name: 'Fortalecimento', exact: true })).toBeVisible();
});

test('Orc Caçador usa a exceção de Sobrevivência, com companheiro futuro', async ({
	page,
}) => {
	await base(page, 'orc', 'hunter');
	await training(page, 'detect', 'brawl');
	await pick(page, 'perk-ancestry-beefy', 'bully');
	await pick(page, 'perk-initial', 'pack-mule');
	await pick(page, 'perk-class-hunter', 'animal-companion');
	const { data } = await exportData(page);
	expect(data.identidade.tamanhoEfetivo).toContain('Agarrar');
	expect(data.habilidades.talentos).toContainEqual(
		expect.objectContaining({
			id: 'animal-companion',
			efeito: expect.stringContaining('Jornada'),
		}),
	);
	expect(
		data.pericias.find(({ id }: { id: string }) => id === 'leadership')
			.trained,
	).toBe(false);
});

for (const [heroClass, mandatory, available, mana] of [
	['druid', 'polymorph', 1, 2],
	['luminary', 'life', 3, 4],
] as const) {
	test(`${heroClass} tem feitiço obrigatório e vagas corretas`, async ({
		page,
	}) => {
		await base(page, 'draken', heroClass, { element: 'cold' });
		await training(page, 'detect', 'brawl');
		await pick(page, 'perk-initial', 'pack-mule');
		for (let index = 0; index < available; index++)
			await pick(
				page,
				`spell-class-${index + 1}`,
				['ward', 'blink', 'guide'][index],
			);
		const { data } = await exportData(page);
		expect(data.magia.feiticos).toHaveLength(available + 1);
		expect(data.magia.feiticos[0].id).toBe(mandatory);
		expect(data.recursos.mana.maximo).toBe(mana);
	});
}

test('exibe pré-requisitos de talentos e símbolos de feitiços na ficha', async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 800 });
	await base(page, 'draken', 'wizard', { element: 'fire' });
	const talents = await openCatalog(page, 'perk-initial');
	const ritualist = talents.locator('[data-choice-id="ritualist"]');
	await expect(ritualist.getByRole('img', { name: 'Utilidade' })).toBeVisible();
	await expect(ritualist.getByRole('img')).toHaveCount(1);
	await expect(ritualist.locator('.perk-requirement-chip')).toHaveText('Treino em Arcanismo ou Misticismo');
	await ritualist.locator('.reference-card-choose').click();
	const perk = catalogTrigger(page, 'perk-initial');
	await expect(perk).toContainText('Ritualista');
	await expect(perk.getByRole('img', { name: 'Utilidade' })).toBeVisible();
	const ritual = await inspectCatalogEntry(page, 'perk-initial', 'ritualist');
	await expect(ritual.getByText('Treino em Arcanismo ou Misticismo', { exact: true })).toBeVisible();
	await page.keyboard.press('Escape');

	const spells = await openCatalog(page, 'spell-class-1');
	const zap = catalogEntry(spells, 'zap');
	await expect(zap.getByRole('img', { name: 'Dano: Choque' })).toBeVisible();
	await zap.locator('.reference-card-choose').click();
	const spell = catalogTrigger(page, 'spell-class-1');
	await expect(spell).toContainText('Relâmpago');
	await expect(spell.getByRole('img', { name: 'Controle' })).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test('Cavaleiro Arcano exige um feitiço com base de dano', async ({ page }) => {
	await base(page, 'draken', 'magus', { element: 'fire' });
	await training(page, 'detect', 'brawl');
	await pick(page, 'perk-initial', 'pack-mule');
	await pick(page, 'spell-class-1', 'ward');
	const remainingSpells = await openCatalog(page, 'spell-class-2');
	await expect(remainingSpells.locator('[data-choice-id="guide"]')).toHaveCount(0);
	await page.keyboard.press('Escape');
	await expectExportAvailability(page, false);
	await expect(page.locator('#damage-base')).toBeVisible();
	await pick(page, 'spell-class-2', 'burn');
	expect(
		(await exportData(page)).data.magia.feiticos.find(
			({ id }: { id: string }) => id === 'burn',
		).damageBase,
	).toBe('Fogo');
});

test('a vaga de classe preserva a escolha explícita e exclui o feitiço já conhecido', async ({
	page,
}) => {
	await base(page, 'draken', 'magus', { element: 'fire' });
	await training(page, 'detect', 'brawl');
	await pick(page, 'perk-initial', 'pack-mule');
	await pick(page, 'spell-class-1', 'ward');
	const slot = page.locator('#spell-class-2');
	await expect(slot).toHaveAttribute('data-selected-id', '');
	const choices = await openCatalog(page, 'spell-class-2');
	await expect(choices.locator('[data-choice-id="ward"]')).toHaveCount(0);
	await page.keyboard.press('Escape');
	await expectExportAvailability(page, false);
	await pick(page, 'spell-class-2', 'burn');
	await expect(catalogTrigger(page, 'spell-class-2').getByRole('img', { name: 'Destruição' })).toBeVisible();
	const burn = await inspectCatalogEntry(page, 'spell-class-2', 'burn');
	await expect(burn.locator('.reference-detail-markers')).toContainText('Dano: Fogo');
	await page.keyboard.press('Escape');
	await expect(slot.getByRole('status')).toHaveCount(0);
	await expectExportAvailability(page, true);
});

test('Afinidade mágica e Segredo arcano pedem escolhas próprias sem repetir feitiços conhecidos', async ({
	page,
}) => {
	await base(page, 'elf', 'wizard');
	await pick(page, 'spell-class-1', 'bless');
	await pick(page, 'perk-initial', 'magical-secret');
	const elf = page.locator('#spell-elf');
	const secret = page.locator('#perk-spell-initial');
	await expect(elf).toHaveAttribute('data-selected-id', '');
	const elvenChoices = await openCatalog(page, 'spell-elf');
	await expect(elvenChoices.locator('[data-choice-id="bless"]')).toHaveCount(0);
	await page.keyboard.press('Escape');
	await pick(page, 'spell-elf', 'ward');
	await expect(secret).toHaveAttribute('data-selected-id', '');
	const secretChoices = await openCatalog(page, 'perk-spell-initial');
	await expect(secretChoices.locator('[data-choice-id="bless"], [data-choice-id="ward"]')).toHaveCount(0);
	await page.keyboard.press('Escape');
	await pick(page, 'perk-spell-initial', 'burn');
	await expect(page.locator('#spell-class-1')).toHaveAttribute('data-selected-id', 'bless');
});

test('mudar a Razão ou a ancestralidade retira apenas os treinos incompatíveis', async ({
	page,
}) => {
	await base(page, 'human', 'jester', { scores: higherReason });
	await selectChoice(page.locator('#potential'), 'reason');
	await reasonTraining(page, 'craft').check();
	await reasonTraining(page, 'medicine').check();
	await reasonTraining(page, 'brawl').check();
	await training(page, 'detect', 'arcana', 'ranged');
	await selectChoice(page.locator('#potential'), 'dexterity');
	await expect(page.locator('#skill-training-count')).toHaveText('5/5 Treinamentos escolhidos');
	await expect(reasonTraining(page, 'ranged')).not.toBeChecked();
	await expect(page.getByRole('button', { name: /Retirar treino sem vaga/ })).toHaveCount(0);
	await chooseCatalog(page, 'ancestry', 'elf');
	await expect(page.locator('#skill-training-count')).toHaveText('4/5 Treinamentos escolhidos');
	await expect(reasonTraining(page, 'arcana')).toBeChecked();
	await expect(reasonTraining(page, 'detect')).toBeChecked();
	await expect(reasonTraining(page, 'detect')).toBeDisabled();
	await expect(reasonTraining(page, 'brawl')).toBeChecked();
	await expect(reasonTraining(page, 'brawl')).toBeEnabled();
	for (const skill of ['craft', 'medicine']) {
		await expect(reasonTraining(page, skill)).toBeChecked();
		await expect(reasonTraining(page, skill)).toBeEnabled();
	}
});

test('Guerreiro humano compra peças e resolve conflito de armas do kit no inventário', async ({
	page,
}) => {
	await base(page, 'human', 'fighter', {
		scores: {
			might: 6,
			dexterity: 4,
			awareness: 6,
			reason: 3,
			presence: 3,
			luck: 4,
		},
	});
	await selectChoice(page.locator('#potential'), 'luck');
	await training(page, 'brawl', 'detect', 'survival');
	await pick(page, 'perk-initial', 'pack-mule');
	await pick(page, 'perk-ancestry', 'new-training');
	await selectChoice(page.locator('#variant-ancestry'), 'medicine');
	await pick(page, 'perk-class-fighter', 'heavy-arms');
	await chooseCatalog(page, 'pack', '');
	await expect(catalogTrigger(page, 'pack')).toContainText('Escolher pacote inicial');
	const starting = (await exportData(page)).data;
	expect(starting.inventario.riqueza.cobre).toBe(30000);
	expect(starting.inventario.espacos.maximo).toBe(16);
	await buy(page, 'light-armor', 'ARMADURA LEVE');
	await buy(page, 'dagger', 'ADAGA');
	await equip(page, 'Armadura Leve').check();
	await equip(page, 'Adaga', 'esquerda').check();
	const fitted = (await exportData(page)).data;
	expect(fitted.inventario.riqueza.cobre).toBe(24000);
	expect(fitted.recursos.armadura).toBe(1);
	expect(
		fitted.salvaguardas.find(({ id }: { id: string }) => id === 'reflex')
			.difficulty,
	).toBe(11);
	await pick(page, 'pack', 'warrior');
	const inventory = page.locator('#wielding .inventory-item-groups');
	const groups = inventory.locator('.inventory-item-group');
	const weaponRows = groups.first().locator('.inventory-item-row');
	await expect(weaponRows.locator('summary')).toHaveText([/Adaga/, /Azagaia/, /Machado/i]);
	await expect(groups.nth(1).getByRole('checkbox', { name: 'Equipar · Armadura Leve' })).toBeVisible();
	expect(await weaponRows.first().locator('summary').evaluate((row) => row.getBoundingClientRect().height)).toBeLessThanOrEqual(36);
	await expect(equip(page, 'Adaga', 'esquerda')).not.toBeChecked();
	await expect(equip(page, 'Azagaia', 'esquerda')).toBeChecked();
	await expect(equip(page, 'Azagaia', 'direita')).toBeChecked();
	await expect(equip(page, 'Armadura Leve')).toBeChecked();
	await expect(equip(page, 'Mochila')).toBeChecked();
	const clothing = equip(page, 'Roupas Comuns');
	await expect(clothing).toBeChecked();
	const { data: dressed } = await exportData(page);
	expect(dressed.escolhas).toMatchObject({ mochilaVestida: 'backpack', roupaVestida: 'casual-clothes' });
	expect(dressed.inventario.espacos.maximo).toBe(18);
	const axe = page.locator('.inventory-item-row').filter({ has: page.locator('#buy-greataxe') });
	const axeLeft = axe.getByRole('checkbox', { name: /Mão esquerda$/ });
	const axeRight = axe.getByRole('checkbox', { name: /Mão direita$/ });
	await axeRight.check();
	await expect(axeLeft).toBeChecked();
	await expect(equip(page, 'Adaga', 'esquerda')).not.toBeChecked();
	await axeLeft.uncheck();
	await expect(axeRight).not.toBeChecked();
	await clothing.uncheck();
	await page.reload();
	await expect(clothing).not.toBeChecked();
	await pick(page, 'pack', 'blacksmith');
	await expect(clothing).not.toBeChecked();
});

test('troca as armas do pacote e mantém o foco comprado na mão esquerda do conjurador', async ({ page }) => {
	await base(page, 'dwarf', 'wizard');
	await buy(page, 'trinket', 'foco');
	await pick(page, 'pack', 'conman');
	const focus = equip(page, 'Foco', 'esquerda');
	await expect(focus).toBeChecked();
	await expect(equip(page, 'Adaga', 'direita')).toBeChecked();
	await expect(equip(page, 'Adaga', 'esquerda')).not.toBeChecked();

	await pick(page, 'pack', 'noble');
	await expect(focus).toBeChecked();
	await expect(equip(page, 'Adaga', 'direita')).toHaveCount(0);
	await page.reload();
	await expect(focus).toBeChecked();
	await expect(equip(page, 'Espada Curta', 'direita')).toBeChecked();
});

test('Cavaleiro Arcano elfo combina os feitiços de classe e de Afinidade mágica', async ({
	page,
}) => {
	await base(page, 'elf', 'magus');
	await training(page, 'medicine', 'survival', 'brawl');
	await pick(page, 'perk-initial', 'pack-mule');
	await pick(page, 'spell-class-1', 'ward');
	await pick(page, 'spell-class-2', 'burn');
	await pick(page, 'spell-elf', 'guide');
	const elfSkill = page.locator('#elfSkill');
	await expectChoice(elfSkill, 'arcana');
	const { data } = await exportData(page);
	expect(data.recursos.mana.maximo).toBe(2);
	expect(data.escolhas.periciaElfica).toBe('arcana');
	expect(data.magia.feiticos.map(({ id }: { id: string }) => id)).toEqual(
		expect.arrayContaining(['burn', 'guide', 'ward']),
	);
	expect(
		data.magia.feiticos.find(({ id }: { id: string }) => id === 'guide')
			.conjuracoes,
	).toEqual([expect.objectContaining({ id: 'arcana', discount: 1 })]);
});

for (const [heroClass, spells, mana, skill] of [
	['revelator', ['ward', 'burn'], 2, 'leadership'],
	['wizard', ['burn', 'ward', 'guide', 'blink'], 4, 'arcana'],
] as const) {
	test(`completa e exporta ${heroClass}`, async ({ page }) => {
		await base(page, 'dwarf', heroClass);
		await training(page, 'detect', 'brawl');
		await pick(page, 'perk-initial', 'pack-mule');
		for (const [index, spell] of spells.entries())
			await pick(page, `spell-class-${index + 1}`, spell);
		const { data } = await exportData(page);
		expect(data.recursos.mana.maximo).toBe(mana);
		expect(data.magia.feiticos.map(({ id }: { id: string }) => id)).toEqual(
			spells,
		);
		expect(
			data.magia.feiticos.every(
				({ conjuracoes }: { conjuracoes: { id: string }[] }) =>
					conjuracoes.some((cast) => cast.id === skill),
			),
		).toBe(true);
	});
}
