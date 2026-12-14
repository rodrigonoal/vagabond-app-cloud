import { characterSprite } from './sprite'
import { glossary } from '@vagabond/rulebook/glossary';
import { perkTitles } from '@vagabond/rulebook/editorial-names';
import { alchemyItems } from '@vagabond/rulebook/magic';
import { deriveAbilities, spellById } from './abilities';
import { baseMovement, deriveGear } from './gear';
import { check, elements, skillIds, skills, statIds, stats } from './choices';
import type { Decisions, Issue, IssueReporter, Stat } from './choices';
import { classGrowth, maxHpForLevel } from './progress';
import type { LevelChoices } from './progress';
import { activeFeatureRevision } from './feature-revision';
import { holyDiverSaves } from './class-modifiers';
import classReference from '@vagabond/rulebook/class-reference.json' with { type: 'json' };
import { classes } from '@vagabond/rulebook/people';
import type { Feature, HeroClass } from '@vagabond/rulebook/people';

export const coreRules = [
	{
		name: 'Testes e críticos',
		text: 'Role d20 e compare com a dificuldade. Passe se igualar ou superar a dificuldade. Um 20 natural é um crítico. Um crítico concede um único benefício: recuperar 1 Sorte em qualquer teste, somar o atributo ao dano ou aplicar o crítico do feitiço em um ataque ou Conjuração, ou ignorar o efeito e usar uma Ação em um Teste de Resistência.',
	},
	{
		name: 'Vantagem, Desvantagem e Sorte',
		text: 'Vantagem acrescenta d6 ao d20, Desvantagem subtrai d6. Eles se cancelam um a um e você só rola um d6. Gaste 1 Sorte para dar Vantagem a um d20 ou rolar novamente um dado seu que ainda não foi resolvido. Um Descanso restaura a Sorte ao valor do atributo. Quando houver dúvida sobre qual herói sofre um efeito, normalmente ele atinge quem tem menos Sorte no momento.',
	},
	{
		name: 'Descanso e Pausa',
		text: 'Descanse e alimente-se durante uma Jornada (6 horas) para restaurar PV e Mana aos máximos e repor Sorte. Se os PV já estiverem no máximo, o Descanso remove 1 Fadiga. Uma vez por Jornada, alimente-se durante uma Pausa para recuperar PV iguais à sua Força.',
	},
	{
		name: 'Dano e dados',
		text: 'Subtraia o dano dos PV. Dano tem mínimo de 0. Faça uma única rolagem de dano para todos os alvos. Armadura reduz dano recebido, exceto de condições. Imunidade impede o dano correspondente. Fraqueza ignora Armadura e Imunidade e acrescenta um dado de dano. Um ser a 0 PV morre. Mortos não recuperam PV. Um dado marcado com !, como 1d6!, explode no maior resultado. Some-o e role outro dado do mesmo tamanho. Repita se o novo dado também explodir. Habilidades podem mudar o resultado que faz explodir. Role um Dado Regressivo (Cd) a cada Rodada, salvo indicação específica. Um 1 reduz o dado um tamanho e termina a contagem se sair em um d4.',
	},
	{
		name: 'Testes sem perícia indicada',
		text: 'Use uma perícia adequada quando a habilidade não indicar qual usar. Para ataques, Armas Brancas ou Briga costumam servir. Para Conjuração, normalmente use Arcanismo.',
	},
	{
		name: 'Rituais e tempo',
		text: 'Um Ritual dura 10 minutos (1 Cena) e pode exigir um item ou a presença de um ser. Uma Rodada equivale a cerca de 10 segundos; uma Cena, a 10 minutos; uma Jornada, a 6 horas. Um dia tem 4 Jornadas.',
	},
	{
		name: 'Estudar',
		text: 'Use uma Jornada para ganhar um Dado de Estudo (d6). No próximo dia, gaste-o para dar Vantagem a um d20 seu. Ao Estudar, você pode trocar uma escolha oferecida por uma habilidade, como um feitiço conhecido.',
	},
	{
		name: 'Concentração e duração contínua',
		text: 'Um efeito que exige Concentração continua ativo até você abandoná-lo, sofrer dano em uma Resistência que falhou por 5 ou mais ou começar a manter Concentração em outro efeito. Um efeito contínuo termina quando é dispensado ou quando o ser que o causou morre.',
	},
	{
		name: 'Ações e Movimento',
		text: 'Em seu turno, use sua Ação e seu Movimento na ordem que quiser. Sua Velocidade se renova no início do turno. Você só pode abrir mão do Movimento para uma habilidade se puder se mover e ainda não tiver usado o Movimento. Abrir mão do Movimento não gasta Velocidade. Em terreno difícil, gaste 2 pés por pé percorrido e fique Vulnerável.',
	},
	{
		name: 'Preparar, Saltar e Correr',
		text: 'Preparar permite usar uma Ação ou Movimento em outro Turno da Rodada. Para Saltar, gaste metade da sua Velocidade e salte até essa distância na horizontal. Correr concede um Movimento extra no turno, igual à sua Velocidade.',
	},
	{
		name: 'Flanquear',
		text: 'Se pelo menos dois aliados estiverem em alcance Imediato do mesmo inimigo e ele tiver no máximo um tamanho a mais do que eles, o inimigo fica Vulnerável e sofre 2 de dano a mais dos ataques.',
	},
	{
		name: 'Distâncias',
		text: 'Cada quadrado no mapa mede 5 pés. Imediato vai até 1 quadrado. Próximo vai além de Imediato até 6 quadrados. Distante fica além de Próximo e à vista na Cena.',
	},
	{
		name: 'Visão e alvos',
		text: 'Se alguma parte de um ser estiver numa área que você pode atingir, ele é afetado. Na escuridão, quem não tem um sentido adequado age como Cego. Um ataque às cegas contra um alvo que você não consegue ver é feito como se você estivesse Vulnerável. Mesmo passando, você só acerta se o alvo estiver na área atingida.',
	},
	{
		name: 'Viagem e temperaturas extremas',
		text: 'Após um Descanso, você pode viajar por duas Jornadas. Cada Jornada adicional de viagem antes de outro Descanso causa 1 Fadiga. A cada Jornada de frio intenso ou calor sufocante, faça um Teste de Resistência de Fortitude. Se falhar, ganhe 1 Fadiga. Imunidade ao frio ou ao fogo, respectivamente, garante sucesso. Em temperaturas extremas, a mesa pode exigir Testes de Resistência em intervalos menores.',
	},
];

const formulaById = new Map(alchemyItems.map((item) => [item.id, item]));
const craftLimits = [
	{ maximum: 6, copper: 100_000 },
	{ maximum: 8, copper: 75_000 },
	{ maximum: 10, copper: 50_000 },
	{ maximum: 12, copper: 25_000 },
	{ maximum: 14, copper: 5_000 },
	{ maximum: 16, copper: 2_000 },
	{ maximum: 18, copper: 100 },
];
const restrainedText =
	'Sua velocidade é 0. Por estar Vulnerável, seus ataques e Testes de Resistência contra ataques têm Desvantagem, e ataques contra você e Testes de Resistência contra seus ataques têm Vantagem.';

function save(
	base: number | null,
	penalty: number,
	name: string,
	ids: Stat[],
	text: string,
	modifiers: string[],
) {
	return {
		name,
		attributes: ids.map((id) => stats[id]),
		base,
		difficulty: base === null ? null : base + penalty,
		penalty,
		text,
		modifiers,
	};
}

type LeveledFeature = Feature & { level: number };

export function classFeaturesAt(entry: HeroClass | undefined, level: number): LeveledFeature[] {
	if (!entry) return [];
	const reference: { name: string; levels: number[]; title?: string; pt?: string; en: string }[] =
		classReference[entry.id as keyof typeof classReference]?.features ?? [];
	const latest = (levels: number[]) => levels.filter((at) => at <= level).at(-1) ?? 1;
	const initial = entry.features.map((feature) => ({
		...feature, level: latest(reference.find(({ name }) => name === feature.original)?.levels ?? []),
	}));
	const unlocked = reference.filter(({ levels }) => levels[0] > 1 && levels[0] <= level);
	return [...initial, ...unlocked.map(({ name, levels, title, pt, en }) => ({
		id: `${entry.id}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
		page: entry.page, original: name, name: title ?? name, text: pt ?? en, englishText: en, level: latest(levels),
	}))];
}

function jesterBorrowedFeatures(state: Decisions, level: number, preview?: LevelChoices): LeveledFeature[] {
	const fromClass = classes.filter(({ id }) => id === 'bard' || id === 'rogue');
	const initial = fromClass.flatMap(({ features }) => features).filter(({ id }) => id === 'virtuoso' || id === 'sneak-attack');
	const acquired = initial.flatMap((feature) => feature.id === state.jesterPath ? [{ ...feature, level: 1 }]
		: level >= 6 && state.jesterPath ? [{ ...feature, level: 6 }] : []);
	if (level === 10) {
		const finale = (preview ?? state.progress?.advances?.[8]?.choices)?.jesterFinale;
		const donor = fromClass.find(({ id }) => id === (finale === 'climax' ? 'bard' : 'rogue'));
		const inherited = classFeaturesAt(donor, 10).find(({ original }) =>
			original === (finale === 'climax' ? 'Climax' : finale === 'lethal-weapon' ? 'Lethal Weapon' : undefined));
		if (inherited) acquired.push({ ...inherited, level: 10 });
	}
	return acquired;
}

export function deriveCharacter(state: Decisions, preview?: LevelChoices, legacyPackLots = false) {
	const issues: Issue[] = [];
	const addIssue: IssueReporter = (area, field, text, severity = 'pending') =>
		issues.push({ area, field, text, severity });
	const abilities = deriveAbilities(state, addIssue, preview);
	const gear = deriveGear(state, abilities, addIssue, legacyPackLots);
	const { ancestry, heroClass, attributes, bonuses, countPerk, level } = abilities;
	const { might, dexterity, awareness, reason, presence, luck } = attributes;
	const abilityHp = maxHpForLevel(might, level, 0);
	const baseHp = maxHpForLevel(might, level, countPerk('tough'));
	const hp = baseHp === null && !gear.relicMinHp ? null : Math.max(baseHp ?? 0, gear.relicMinHp);
	const speedBase = baseMovement(dexterity);
	const speedParts = {
		ancestry: ancestry?.speedBonusFeet ?? 0,
		relic: gear.relicSpeed,
		skirmisher: 5 * countPerk('skirmisher'),
		treadsLightly: 5 * countPerk('treads-lightly'),
		class: heroClass?.id === 'barbarian' || heroClass?.id === 'hunter' ? 5 * Math.floor((level + 2) / 4) : 0,
	};
	const speedBonus = speedParts.ancestry + speedParts.relic + speedParts.skirmisher + speedParts.treadsLightly + speedParts.class;
	const speed =
		speedBase === null || gear.restrained === null
			? null
			: gear.restrained
				? 0
				: Math.max(speedBase + speedBonus, gear.relicMinSpeed);
	const crawl = speedBase === null ? null : speedBase * 3;
	const travel = speed === null ? null : speed / 5;
	const draconicElement =
		ancestry?.id === 'draken' && Object.hasOwn(elements, state.resistance)
			? state.resistance
			: '';
	const resistance = draconicElement ? elements[draconicElement] : undefined;
	// Regra da mesa: elfos jogadores são isentos da fraqueza feérica a ferro frio (p. 82).
	const weaknesses: { id: string; pt: string; en: string }[] = [];
	if (ancestry?.id === 'draken' && !draconicElement)
		addIssue(
			'identidade',
			'resistance',
			'Escolha o elemento do Draconato.',
		);
	const reflexNotes: string[] = [];
	if (ancestry?.id === 'halfling' || ancestry?.id === 'goblin')
		reflexNotes.push(
			'Ignore Desvantagem em Testes de Resistência de Reflexo.',
		);
	if (heroClass?.id === 'dancer')
		reflexNotes.push('Role dois d20 e use o maior resultado.');
	if (countPerk('skirmisher'))
		reflexNotes.push(
			`${perkTitles.skirmisher} reduz a penalidade de armadura em até ${countPerk('skirmisher')}.`,
		);

	const formulas = [];
	const startingFormulas = heroClass?.formulae?.count ?? 0;
	const startingPrice = (heroClass?.formulae?.maxSilver ?? 0) * 100;
	const grownFormulas = heroClass && classGrowth(heroClass, level).formulae;
	const maxFormulas = grownFormulas?.count ?? 0;
	const maxPrice = (grownFormulas?.maxSilver ?? 0) * 100;
	const eligible = maxFormulas
		? alchemyItems.filter(({ price }) => price <= maxPrice)
		: [];
	const used = new Set<string>();
	const revisions = state.progress?.revisions ?? [];
	const revisedFormulaPrice = (at: number | undefined, previous: number) => at && heroClass
		? (classGrowth(heroClass, at).formulae?.maxSilver ?? 0) * 100
		: previous;
	if (startingFormulas) {
		for (const [index, id] of state.formulas.entries()) {
			if (!id) continue;
			const item = formulaById.get(id);
			const revision = activeFeatureRevision(revisions, state.heroClass, { kind: 'formula', index }, id);
			if (
				!item ||
				item.price > revisedFormulaPrice(revision?.level, startingPrice) ||
				used.has(id) ||
				formulas.length >= startingFormulas
			) {
				addIssue(
					'alquimia',
					`formula-${id}`,
					'A fórmula é repetida, excede o valor permitido ou está sem vaga.',
					'error',
				);
			} else {
				formulas.push(item);
				used.add(id);
			}
		}
		const remaining = startingFormulas - formulas.length;
		if (remaining > 0)
			addIssue(
				'alquimia',
				'formulas',
				`Escolha mais ${remaining} ${remaining === 1 ? 'fórmula' : 'fórmulas'}.`,
			);
	} else if (state.formulas.some(Boolean))
		addIssue(
			'alquimia',
			'formulas',
			'As fórmulas estão sem uma fonte de aprendizado ativa.',
			'error',
		);
	const learnFormula = (choice: string | undefined, next: number) => {
		const prior = heroClass && classGrowth(heroClass, next - 1).formulae;
		const gained = heroClass && classGrowth(heroClass, next).formulae;
		const revision = choice && activeFeatureRevision(revisions, state.heroClass, { kind: 'advance-formula', level: next }, choice);
		const options = prior && gained && gained.count > prior.count
			? alchemyItems.filter(({ id, price }) => price <= revisedFormulaPrice(revision ? revision.level : undefined, gained.maxSilver * 100) && !used.has(id)) : [];
		if (choice !== undefined || options.length) {
			const formula = options.find(({ id }) => id === choice);
			if (formula) { formulas.push(formula); used.add(formula.id); }
			else addIssue('progressao', `level-${next}-formula`, `Nível ${next} · Escolha uma fórmula disponível.`, choice === undefined ? 'pending' : 'error');
		}
		return options;
	};
	state.progress?.advances?.forEach(({ choices }, index) => learnFormula(choices.formula, index + 2));
	const formulaOptions = preview && learnFormula(preview.formula, level);

	const skillsList = skillIds.map((id) => {
		const { name, stat, text } = skills[id];
		const trained = abilities.trainings.has(id);
		const socialCrit =
			id === 'influence' && countPerk('silver-tongued') > 0
				? 20 - countPerk('silver-tongued')
				: undefined;
		return {
			id,
			name,
			stat,
			text,
			trained,
			base: check(attributes[stat], false),
			difficulty: check(attributes[stat], trained),
			socialCrit,
			sources: abilities.trainings.get(id) ?? [],
		};
	});
	const craftDifficulty = check(reason, abilities.trainings.has('craft'));
	const craftLimit =
		craftDifficulty === null
			? null
			: (craftLimits.find(({ maximum }) => craftDifficulty <= maximum)
					?.copper ?? null);
	const saveConditions =
		ancestry?.id === 'dwarf'
			? [
					{
						id: 'sturdy',
						pt: 'Vantagem em Testes de Resistência contra ficar Amedrontado, Enjoado ou ser Empurrado.',
						en: 'Favor on Saves against becoming Frightened, Sickened or being Shoved.',
					},
				]
			: ancestry?.id === 'goblin'
				? [
						{
							id: 'scavenger',
							pt: 'Vantagem em Testes de Resistência contra ficar Enjoado.',
							en: 'Favor on Saves against becoming Sickened.',
						},
					]
				: [];
	if (heroClass?.id === 'jester' && level >= 2) {
		const threshold = 20 - Math.ceil(level / 4);
		saveConditions.push({
			id: 'jester-reflex-critical',
			pt: `Reflexo · Crítico com ${threshold} ou mais.`,
			en: `Reflex · Crit on ${threshold} or higher.`,
		});
	}
	const will =
		ancestry?.id === 'halfling'
			? [
					'Contra Amedrontado, rerrole uma falha uma vez por Teste de Resistência.',
				]
			: [];
	const holyDiver = heroClass?.id === 'revelator' && level >= 10;
	const blessing = holyDiver ? [holyDiverSaves.bless.pt] : [];
	const baseSaves = [
		{
			id: 'endure' as const,
			...save(
				check(might, true),
				0,
				glossary.saves.endure,
				['might'],
				'Resista a venenos, temperaturas extremas, contenções, petrificação e outros efeitos físicos.',
				blessing,
			),
		},
		{
			id: 'reflex' as const,
			...save(
				dexterity === undefined || awareness === undefined
					? null
					: 20 - dexterity - awareness,
				gear.armorPenalty,
				glossary.saves.reflex,
				['dexterity', 'awareness'],
				'Evite ataques, explosões, armadilhas e efeitos súbitos.',
				[...reflexNotes, ...blessing],
			),
		},
		{
			id: 'will' as const,
			...save(
				reason === undefined || presence === undefined
					? null
					: 20 - reason - presence,
				0,
				glossary.saves.will,
				['reason', 'presence'],
				'Resista a encantamentos, medo, controle psíquico e outros efeitos mentais.',
				[...will, ...blessing],
			),
		},
	];
	const traits = ancestry?.features ?? [];
	const features = classFeaturesAt(heroClass, level);
	if (heroClass?.id === 'jester') features.push(...jesterBorrowedFeatures(state, level, preview));
	const sneakAttackDice = features.some(({ id }) => id === 'sneak-attack') ? Math.ceil(level / 3) : undefined;
	const conditions = gear.restrained
		? [{ id: 'restrained', name: 'Contido', text: restrainedText }]
		: [];
	const immunities = features.some(({ id }) => id === 'revelator-divine-resolve')
		? ['blinded', 'paralyzed', 'sickened'] as const : [];
	const reduction = ancestry?.damageReduction;
	const damageImmunities = ancestry?.damageImmunities ?? [];
	const inheritedDamage = reduction === 'innate-spell'
		? spellById.get(abilities.innateSpell ?? '')?.damageBase : reduction;
	const damageReduction = inheritedDamage ? { damage: inheritedDamage, amount: Math.ceil(level / 2) } : undefined;
	const senses = ancestry?.darksight || countPerk('infravision') || gear.relicDarksight
		? [
				{
					name: 'Visão no escuro',
					text: 'Você pode enxergar na escuridão.',
				},
			]
		: [];
	const modes = [
		{ name: 'Caminhada', text: 'Movimento terrestre em chão firme.' },
	];
	const wildMovement = heroClass?.id === 'hunter' && level >= 2;
	if (wildMovement || ancestry?.movement?.includes('climb') || countPerk('climber'))
		modes.push({
			name: 'Escalada',
			text: 'Ignore terreno difícil causado por escalada.',
		});
	if (wildMovement || ancestry?.movement?.includes('swim') || countPerk('swimmer'))
		modes.push({
			name: 'Natação',
			text: 'Ignore terreno difícil causado por líquidos.',
		});

	return {
		...abilities,
		gear,
		sprite: characterSprite(state, gear),
		issues,
		ready: issues.length === 0,
		traits,
		features,
		sneakAttackDice,
		conditions,
		immunities,
		damageReduction,
		damageImmunities,
		senses,
		modes,
		stats: statIds.map((id) => ({
			id,
			name: stats[id],
			base: state.base[id] ?? null,
			value: attributes[id] ?? null,
			bonuses: bonuses[id] ?? [],
		})),
		skillList: skillsList,
		saves: gear.relicProtection ? baseSaves.map((entry) => ({ ...entry,
			difficulty: entry.difficulty === null ? null : entry.difficulty - gear.relicProtection,
		})) : baseSaves,
		saveConditions,
		weaknesses,
		hp,
		hpParts: { ability: abilityHp, tough: baseHp !== null && abilityHp !== null ? baseHp - abilityHp : 0 },
		luck: luck ?? null,
		speedBase,
		speedBonus,
		speedParts,
		speed,
		crawl,
		travel,
		resistance,
		draconicElement,
		effectiveSize:
			ancestry?.id === 'orc' ? 'Grande para Agarrar e Empurrar' : null,
		natural:
			ancestry?.id === 'draken'
				? traits.find(({ id }) => id === 'breath-attack')
				: undefined,
		formulas,
		maxFormulas,
		maxPrice,
		eligible,
		formulaOptions,
		craftLimit,
	};
}

export type Character = ReturnType<typeof deriveCharacter>;
