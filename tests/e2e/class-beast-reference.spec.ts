import { expectChoice, selectChoice, withSelectionOptions } from './selection'
import { expect, test } from '@playwright/test';
import { catalogEntry, catalogTrigger, inspectCatalogEntry, openCatalog, openCreationShop, shopItem } from './catalog';

test.describe('seletores por toque', () => {
	test.use({
		viewport: { width: 360, height: 800 },
		isMobile: true,
		hasTouch: true,
	});

	test('escolhe a classe e ajusta a quantidade sem focar campos de digitação', async ({
		page,
	}) => {
		await page.goto('/');
		const editableFocus = page.locator(
			'input:focus, textarea:focus, [contenteditable=true]:focus',
		);
		const ancestry = catalogTrigger(page, 'ancestry');
		await ancestry.tap();
		await expect(editableFocus).toHaveCount(0);
		await catalogEntry(page.getByRole('dialog', { name: 'Ancestralidade' }), 'draken').locator('.reference-card-choose').tap();
		await expect(ancestry).toHaveText('Draconato');
		await expect(page.getByRole('combobox', { name: 'Elemento dracônico' })).toBeVisible();

		const heroClass = catalogTrigger(page, 'heroClass');
		await heroClass.tap();
		await expect(editableFocus).toHaveCount(0);
		await catalogEntry(page.getByRole('dialog', { name: 'Classe' }), 'druid').locator('.reference-card-choose').tap();
		await expect(heroClass).toHaveText('Druida');
		await expect(catalogTrigger(page, 'pack')).toBeVisible();

		const druid = await inspectCatalogEntry(page, 'heroClass', 'druid');
		const difficulty = druid.getByRole('img', { name: 'Dificuldade de jogar · 3 de 5' });
		await difficulty.tap();
		await expect(page.getByRole('tooltip')).toHaveText('Dificuldade de jogar');
		await difficulty.tap();
		await page.keyboard.press('Escape');

		const shop = await openCreationShop(page);
		await expect(shop.getByRole('searchbox')).toBeVisible();
		await expect(shop.getByRole('searchbox')).toBeInViewport();
		await expect(shop.getByRole('button', { name: 'Concluir' })).toBeInViewport();
		await shop.getByRole('button', { name: 'Armas', exact: true }).tap();
		await shop.getByRole('searchbox').fill('adaga');
		await shopItem(shop, 'dagger').getByRole('button', { expanded: false }).tap();
		const decrease = shop.getByRole('button', {
			name: 'Diminuir · Quantidade',
			exact: true,
		});
		await expect(decrease).toBeDisabled();
		await shop
			.getByRole('button', { name: 'Aumentar · Quantidade', exact: true })
			.tap();
		await expect(
			shop.getByRole('spinbutton', { name: 'Quantidade', exact: true }),
		).toHaveValue('2');
		await decrease.tap();
		await expect(decrease).toBeDisabled();
		await expect(editableFocus).toHaveCount(0);
		expect(
			await page.evaluate(
				() => document.documentElement.scrollWidth <= window.innerWidth,
			),
		).toBe(true);
	});
});

test('coloca equipamento antes de combate e identifica o estilo das classes ao escolher', async ({
	page,
}) => {
	await page.goto('/');
	await expect(page.getByLabel('Nome do personagem')).toBeVisible();
	const sections = await page
		.locator('section:is(#equipamento, #combate)')
		.evaluateAll((nodes) => nodes.map(({ id }) => id));
	expect(sections).toEqual(['equipamento', 'combate']);
	await expect(
		page.getByRole('navigation', { name: 'Seções da ficha' }),
	).toHaveCount(0);

	const classes = await openCatalog(page, 'heroClass');
	const fighter = catalogEntry(classes, 'fighter');
	const fighterCategories = fighter.locator('.reference-card-read').getByRole('img');
	await expect(fighterCategories.nth(0)).toHaveAccessibleName('Treino em Armas Brancas');
	await expect(fighterCategories.nth(1)).toHaveAccessibleName('Treino em Pontaria');
	await expect(fighterCategories.filter({ hasText: 'Conjurador' })).toHaveCount(0);
	const difficulty = fighter.getByRole('img', { name: 'Dificuldade de jogar · 1 de 5' });
	await expect(difficulty).not.toHaveAttribute('title');
	const rogue = catalogEntry(classes, 'rogue').locator('.reference-card-read').getByRole('img');
	await expect(rogue.nth(0)).toHaveAccessibleName('Treino em Acuidade');
	await expect(rogue.nth(1)).toHaveAccessibleName('Treino em Pontaria');
	await expect(catalogEntry(classes, 'alchemist').getByRole('img', { name: 'Treino em Ofício' })).toBeVisible();
	await expect(catalogEntry(classes, 'pugilist').getByRole('img', { name: 'Treino em Briga' })).toBeVisible();
	const druid = catalogEntry(classes, 'druid');
	await expect(druid.getByRole('img', { name: 'Conjurador' })).toBeVisible();
	await druid.locator('.reference-card-choose').click();
	await expect(catalogTrigger(page, 'heroClass')).toHaveText('Druida');
});

test('consulta a progressão de classe sem mudar a ficha', async ({ page }) => {
	await page.goto('/#referencia-classes');
	const cards = page.getByRole('list', { name: 'Classes', exact: true });
	await expect(cards.getByRole('listitem')).toHaveCount(19);
	const vanguard = cards
		.getByRole('listitem')
		.filter({
			has: page.getByRole('heading', { name: 'Vanguarda', exact: true }),
		});
	await vanguard.getByRole('button', { name: 'Ver classe Vanguarda' }).click();
	const vanguardDetail = page.getByRole('dialog', { name: 'Vanguarda' });
	await expect(vanguardDetail.locator('.reference-detail-markers')).toContainText('Treino em Armas Brancas');
	await expect(vanguardDetail.locator('.reference-detail-markers')).toContainText('Treino em Briga');
	await page.keyboard.press('Escape');
	const wizard = cards
		.getByRole('listitem')
		.filter({
			has: page.getByRole('heading', { name: 'Mago', exact: true }),
		});
	await expect(wizard.getByText(/^Dificuldade de jogar/)).toHaveCount(0);
	await wizard.locator('.class-difficulty').hover();
	await expect(wizard.locator('.class-difficulty')).not.toHaveCSS(
		'cursor',
		'help',
	);
	await expect(page.getByRole('tooltip')).toHaveText('Dificuldade de jogar');
	await wizard.getByRole('button', { name: 'Ver classe Mago' }).click();
	const wizardDetail = page.getByRole('dialog', { name: 'Mago' });
	await expect(wizardDetail.locator('.reference-detail-markers')).toContainText('Conjurador');
	await expect(wizardDetail.locator('.reference-detail-markers')).toContainText('Treino em Ofício');
	await page.keyboard.press('Escape');
	await cards.getByRole('button', { name: 'Ver classe Druida' }).click();
	const detail = page.getByRole('dialog', { name: 'Druida' });
	await expect(
		detail.getByRole('heading', { name: 'Habilidades de Classe', exact: true }),
	).toBeVisible();
	await expect(
		detail.getByRole('heading', { name: 'Progressão' }),
	).toBeVisible();
	await expect(
		detail
			.getByRole('row')
			.filter({
				has: page.getByRole('rowheader', { name: '3', exact: true }),
			}),
	).toContainText('Habilidade à escolha');
	const finalLevel = detail
		.getByRole('row')
		.filter({
			has: page.getByRole('rowheader', { name: '10', exact: true }),
		});
	await expect(finalLevel.getByRole('cell')).toHaveText([
		'Tempestade Interior · Força da Natureza',
		'5',
		'20',
		'6',
	]);
	const savagery = detail.locator('.reference-abilities dt').filter({ hasText: 'Selvageria' });
	await expect(savagery).toContainText('Níveis 4, 8');
	await expect(savagery.getByRole('img', { name: 'Ofensiva' })).toBeVisible();
	await expect(savagery.getByRole('img')).toHaveCount(1);
	await expect(detail.getByText('Soltar a Fera', { exact: false }).last()).toBeVisible();
	await page.keyboard.press('Escape');
	await cards
		.getByRole('button', { name: 'Ver classe Guerreiro', exact: true })
		.click();
	await expect(page.getByRole('dialog').locator('.lucide-sword')).toHaveCount(
		1,
	);
	await page.keyboard.press('Escape');
	await cards.getByRole('button', { name: 'Ver classe Alquimista' }).click();
	await expect(
		page
			.getByRole('dialog')
			.getByRole('columnheader', { name: 'Fórmulas' }),
	).toBeVisible();
	await expect(
		page
			.getByRole('dialog')
			.getByText('Matéria-prima', { exact: false })
			.last(),
	).toBeVisible();
});

test('consulta Metamorfose por DV e preserva os marcadores de feras', async ({
	page,
}) => {
	await page.setViewportSize({ width: 360, height: 780 });
	await page.goto('/#referencia-feras');
	await expectChoice(page.getByRole('combobox', { name: 'Consultar' }), 'druid');
	const hitDice = page.getByRole('combobox', { name: 'Dados de Vida' });
	await expectChoice(hitDice, '');
	const cards = page.getByRole('list', { name: 'Bestiário', exact: true });
	const expectMarkers = async (name: string, labels: string[]) => {
		await cards.getByRole('button', { name: 'Ver ficha de ' + name, exact: true }).click();
		const detail = page.getByRole('dialog', { name, exact: true });
		const markers = detail.locator('.reference-detail-markers');
		for (const label of labels) await expect(markers.getByText(label, { exact: true })).toBeVisible();
		await page.keyboard.press('Escape');
	};
	await expectMarkers('Coruja', ['Voo · 24 m', 'Visão no escuro', 'Ágil']);
	await expectMarkers('Almiraj', ['Ágil']);
	await expectMarkers('Enguia Elétrica', ['Natação · 12 m']);
	await expectMarkers('Naja', ['Ataque venenoso']);
	const mastodon = page.getByRole('button', {
		name: 'Ver ficha de Mastodonte',
	});
	const thunderfoot = page.getByRole('button', {
		name: 'Ver ficha de Pé-De-Trovão',
	});
	await expect(mastodon).toHaveCount(0);
	await expect(thunderfoot).toHaveCount(0);
	await expect(
		page.getByRole('button', { name: 'Ver ficha de Acólito' }),
	).toHaveCount(0);
	await selectChoice(hitDice, '2');
	await expect(
		cards.getByRole('heading', { name: 'Coruja', exact: true }),
	).toHaveCount(0);
	const beastSearch = page.getByRole('searchbox', {
		name: 'Buscar criaturas',
	});
	await beastSearch.fill('coruja');
	await expect(page.getByRole('status')).toHaveText(
		'Nenhum resultado encontrado.',
	);
	await selectChoice(hitDice, '');
	await expect(
		cards.getByRole('heading', { name: 'Coruja', exact: true }),
	).toBeVisible();
	await beastSearch.fill('veneno');
	await expect(
		cards.getByRole('heading', { name: 'Naja', exact: true }),
	).toBeVisible();
	await beastSearch.fill('');
	await selectChoice(hitDice, '2');
	await expect(
		cards.getByRole('heading', { name: 'Aranha Gigante', exact: true }),
	).toHaveCount(0);
	await expectMarkers('Cavalo de Montaria', ['Porte de montaria para um ser Médio']);
	await expectMarkers('Lobo', ['Caça em grupo']);
	await selectChoice(hitDice, '3');
	await expectMarkers('Crocodilo', ['Natação · 12 m', 'Pode deixar o alvo Contido', 'Porte de montaria para um ser Médio']);
	await beastSearch.fill('montaria');
	await expect(
		cards.getByRole('heading', {
			name: 'Crocodilo',
			exact: true,
		}),
	).toBeVisible();
	await beastSearch.fill('');

	await selectChoice(hitDice, '6');
	await expect(
		cards.getByRole('heading', {
			name: 'Crocodilo',
			exact: true,
		}),
	).toHaveCount(0);
	await expectMarkers('Aranha Gigante', ['Escalada e aderência · 14 m', 'Teias', 'Ataque venenoso', 'Porte de montaria para um ser Médio']);
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= window.innerWidth,
		),
	).toBe(true);

	await withSelectionOptions(hitDice, (options) => expect(options.and(options.page().locator("[data-option-id=\"13\"]"))).toHaveCount(0));
	await selectChoice(hitDice, '12');
	await expect(mastodon).toHaveCount(0);
	await expect(thunderfoot).toHaveCount(0);
	await beastSearch.fill('lesma gigante');
	await page.getByRole('button', { name: 'Ver ficha de Lesma Gigante' }).click();
	const detail = page.getByRole('dialog', { name: 'Lesma Gigante' });
	await expect(
		detail.getByText(/Metamorfose a partir do nível/),
	).toContainText('10');
	await expect(detail.locator('dt').filter({ hasText: /^Cuspir Ácido\b/i })).toBeVisible();
	await expect(detail.getByText('12', { exact: true })).toBeVisible();
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= window.innerWidth,
		),
	).toBe(true);
});
