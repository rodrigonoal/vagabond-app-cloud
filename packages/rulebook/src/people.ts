import type { DamageBase } from './magic';
import { glossary } from './glossary';
import {
	classFeatureTitles,
	editorialTitle,
	formerPerkTitles,
	perkTitles,
	spellTitles,
	titleCase,
	traitTitles,
} from './editorial-names';

type StatId =
	| 'might'
	| 'dexterity'
	| 'awareness'
	| 'reason'
	| 'presence'
	| 'luck';

export type Requirement =
	| { kind: 'stat'; stat: StatId; min: number }
	| { kind: 'training'; any: string[] }
	| { kind: 'spell'; any: string[] }
	| { kind: 'object-spell' }
	| { kind: 'chosen-stat' };

export interface Feature {
	id: string;
	name: string;
	aliases?: string[];
	original: string;
	page: number;
	text: string;
	englishText?: string;
}

export interface Perk extends Feature {
	requires: Requirement[];
	homebrew?: true;
	repeat?: number | 'unlimited';
	choice?: 'attribute' | 'training' | 'spell' | 'being-type';
}

export interface Ancestry {
	homebrew?: true;
	id: string;
	name: string;
	original: string;
	page: number;
	type: string;
	size: string;
	features: Feature[];
	trainings?: string[];
	perks?: string[];
	trainingsChoice?: true | readonly string[];
	perkGrantChoices?: readonly string[];
	spellbookPreview?: true;
	description: { pt: string; en: string };
	speedBonusFeet?: number;
	armorBonus?: number;
	slotsBonus?: number;
	movement?: readonly ('climb' | 'swim')[];
	darksight?: true;
	innateCasting?: {
		spell: string | readonly string[];
		chooseSkill?: true;
		deliveryDiscount?: number;
		voiceTrinket?: true;
	};
	damageReduction?: DamageBase | 'innate-spell';
	damageImmunities?: readonly DamageBase[];
}

export interface HeroClass {
	id: string;
	name: string;
	original: string;
	page: number;
	features: Feature[];
	trainings: string[];
	extraTrainings?: number;
	spellbookPreview?: true;
	perks?: string[];
	recommended: string[];
	perkChoice?: 'fighter' | 'hunter' | 'witch' | 'bard';
	casting?: {
		skill: string;
		spells: number;
		mana: number;
		castMax: number;
		requiredSpell?: string;
		damageBase?: true;
	};
	formulae?: { count: number; maxSilver: number };
	slotsBonus?: number;
}

type Text = [id: string, name: string, original: string, text: string, englishText?: string];
const feature = (
	page: number,
	[id, name, original, text, englishText]: Text,
	titles: Readonly<Record<string, string>>,
): Feature => ({
	id,
	...editorialTitle(titles, id, name),
	original,
	page,
	text,
	...(englishText && { englishText }),
});
const ancestry = (
	page: number,
	id: string,
	name: string,
	original: string,
	type: string,
	texts: Text[],
	options: Omit<Ancestry, 'id' | 'name' | 'original' | 'page' | 'type' | 'size' | 'features'>,
): Ancestry => ({
	id,
	name,
	original,
	page,
	type,
	size: 'Médio',
	features: texts.map((entry) => feature(page, entry, traitTitles)),
	...options,
});

const kindledDescription = {
	pt: 'Descendentes dos elementais primordiais nascidos da Centelha da Criação, têm forma humanoide e afinidade inata com os elementos.',
	en: 'Descendants of primal elementals born from the Spark of Creation, Kindled are humanoid primordials with an innate affinity with the elements.',
};
const previewDarksight: Text = ['darksight', 'Visão no escuro', 'Darksight', 'A escuridão não deixa você Cego.', 'You aren’t Blinded by Dark.'];
const swift: Text = ['swift', 'Veloz', 'Swift', 'Você recebe um bônus de 5 pés na Velocidade.', 'You have a 5-foot bonus to Speed.'];
const previewAncestry = (
	id: string, name: string, original: string, type: string, texts: Text[], options: Parameters<typeof ancestry>[6],
) => ancestry(0, id, name, original, type, texts, { ...options, spellbookPreview: true });
const kindled = (
	id: string, name: string, original: string, element: string, englishElement: string,
	spell: keyof typeof spellTitles, englishSpell: string, body: Text[], options: Omit<Parameters<typeof ancestry>[6], 'description'> = {},
) => previewAncestry(id, name, original, 'Primordial', [
		['affinity-' + id, 'Afinidade ' + element, englishElement + ' Affinity',
			`Você conhece o feitiço ${titleCase(spellTitles[spell])} e pode Conjurá-lo com uma perícia de sua escolha e desconto de 1 Mana na Forma de Entrega.`,
			`You know the ${englishSpell} Spell and can choose a skill to Cast it with a 1 Mana discount on Delivery.`],
		...body,
	], { ...options, innateCasting: { spell, chooseSkill: true, deliveryDiscount: 1 }, description: kindledDescription });
const elementalForm = (id: string, name: string, original: string, damage: string, englishDamage: string): Text =>
	[id, name, original, `Reduza o dano de ${damage} que sofrer pela metade do seu nível, arredondada para cima.`,
		`You reduce ${englishDamage}-based damage by half your Level, rounded up.`];

export const ancestries: Ancestry[] = [
	ancestry(0, 'ratman', 'Ratazana', 'Ratman', 'Criptídeo', [
		['nimble', 'Ágil', 'Nimble', `Você ganha a habilidade ${titleCase(perkTitles.skirmisher)} e ignora Desvantagem nos Testes de Resistência de Reflexo.`, 'You gain the Skirmisher Perk and ignore Hinder on Reflex Saves.'],
		['filthy-bite', 'Mordida imunda', 'Filthy Bite', 'Sua mordida é uma arma de Briga que causa d4 de dano. Uma vez por Turno, ao causar dano com ela, você pode deixar o Alvo Enjoado (Cd4).', 'Your bite is a Brawl Weapon that deals d4 damage. Once per Turn, when you deal damage with it, you can make the Target Sickened (Cd4).'],
		['keen-smell', 'Faro aguçado', 'Keen Smell', 'Você tem Vantagem em Testes de Detectar pelo olfato. Pode reconhecer seres familiares pelo cheiro e seguir rastros de odor.', 'You have Favor on Detect Checks involving smell. You can recognize familiar Beings by scent and follow scent trails.'],
	], { homebrew: true, perks: ['skirmisher'], description: {
		pt: 'De focinho pontudo, orelhas redondas e cauda comprida e sem pelos, as ratazanas prosperam nos portos, nas cidades cheias e nas galerias subterrâneas. Têm fama de entrar onde ninguém entra e sair vivas de onde ninguém sai.',
		en: 'Whiskered folk with pointed snouts, round ears and long hairless tails, Ratmen thrive in crowded cities, harbor districts and underground settlements. They have a knack for slipping into forbidden places and living to tell the tale.',
	} }),
	ancestry(23, 'human', 'Humano', 'Human', 'Humanoide', [
		[
			'aptitude',
			'Aptidão',
			'Aptitude',
			'Ganhe uma habilidade de sua escolha para a qual cumpra os pré-requisitos e um treinamento de sua escolha.',
		],
		[
			'strong-potential',
			'Grande potencial',
			'Strong Potential',
			'Aumente um atributo de sua escolha em 1, até o máximo de 7.',
		],
	], { trainingsChoice: true, description: {
		pt: "Os humanos são seres sociáveis e costumam ter papel central na formação de grandes civilizações onde muitas culturas se misturam. A tendência a construir impérios vastos e a desenvolver uma enorme diversidade de culturas faz deles aventureiros que se adaptam com muita facilidade.",
		en: "Humans are social beings that tend to be central in the development of major, diverse melting pot civilizations. Their tendency to develop wide, sprawling empires and a huge pool of cultures makes them extremely adaptable adventurers.",
	} }),
	ancestry(
		24,
		'dwarf',
		'Anão',
		'Dwarf',
		'Humanoide',
		[
			[
				'darksight',
				'Visão no escuro',
				'Darksight',
				`Você ganha a habilidade ${titleCase(perkTitles.infravision)}.`,
			],
			[
				'sturdy',
				'Robusto',
				'Sturdy',
				'Você tem Vantagem nos Testes de Resistência contra ficar Amedrontado, Enjoado ou ser Empurrado.',
			],
			[
				'dwarf-tough',
				'Resistente',
				'Tough',
				`Você ganha a habilidade ${titleCase(perkTitles.tough)}.`,
			],
		],
		{ perks: ['infravision', 'tough'], description: {
			pt: "Os anões são feitos de matéria mais resistente. Alguns mitos dizem que eles são forjados. Nessas histórias, os deuses esculpiram os anões pouco depois da formação das montanhas e lhes deram vontades de ferro, línguas de prata e corações de ouro.\n\nSão um povo industrioso que vem de alguns dos ambientes mais extremos. Quando acham um minério raro, fundam o povoado sobre o maior veio que encontrarem. Procurar um rio por perto e terras propícias ao cultivo fica para depois.",
			en: "Dwarves are built from sterner stuff, with some myths saying dwarves aren’t born, they’re forged. These myths speak of gods sculpting the dwarves shortly after the formation of mountains, granting them iron wills, silver tongues, and golden hearts.\n\nThey are an industrious people who hail from some of the most extreme environments. If dwarves discover rare ore, they don’t look for a nearby river and suitable land for farming; they’ll found the town right on the biggest vein they can find and figure the rest out later.",
		} },
	),
	ancestry(
		24,
		'elf',
		'Elfo',
		'Elf',
		'Feérico',
		[
			[
				'ascendancy',
				'Ascendência',
				'Ascendancy',
				'Você é treinado em Detecção e em mais uma perícia de sua escolha.',
			],
			[
				'elven-eyes',
				'Olhos élficos',
				'Elven Eyes',
				'Você tem Vantagem nos Testes de Detecção baseados na visão.',
			],
			[
				'naturally-attuned',
				'Sintonia natural',
				'Naturally Attuned',
				"Você ganha Segredo arcano (p. 70). Conjure o feitiço escolhido com Arcanismo, Influência ou Misticismo. Uma vez por rodada, reduza em 1 Mana o custo da Forma de Entrega desse feitiço.",
			],
		],
		{ trainings: ['detect'], trainingsChoice: true, description: {
			pt: "Os elfos são conhecidos pela estatura alta, pela beleza etérea e pela curiosidade apaixonada por tudo que desperta admiração. Essa paixão se manifesta nas roupas, na língua, nas artes e na culinária. Os elfos procuram fazer de cada momento algo que valha a pena saborear. Entre todos os povos do mundo, é provável que nenhum conviva com tanta paz e tolerância com os feéricos, a fauna e a flora quanto eles.",
			en: "Elves are known for their tall height, ethereal beauty, and inquisitive passion to witness awe. This passion embodies itself in their clothing, language, arts, and cuisine, as elves seek to make every moment one worth savoring. Of all the peoples that inhabit the world, it is likely no other lives as peacefully and permissively with the fae, fauna, and flora as elves.",
		} },
	),
	ancestry(
		25,
		'halfling',
		glossary.people.halfling,
		'Halfling',
		'Humanoide',
		[
			[
				'fearless',
				'Destemido',
				'Fearless',
				'Você pode rerrolar um Teste de Resistência de Vontade fracassado contra ficar Amedrontado uma vez por Teste de Resistência.',
			],
			[
				'nimble',
				'Ágil',
				'Nimble',
				`Você ganha a habilidade ${titleCase(perkTitles.skirmisher)} e ignora Desvantagem nos Testes de Resistência de Reflexo.`,
			],
			[
				'tricksy',
				'Astucioso',
				'Tricksy',
				'Quando recupera Sorte com um Descanso, ganha 1 ponto adicional de Sorte.',
			],
		],
		{ perks: ['skirmisher'], description: {
			pt: "Os hobbits são um povo valente que vive nas colinas do condado. São conhecidos por viver intensamente, se mostrar à altura de qualquer desafio e encontrar prazer até nos próprios fracassos. Destemidos e rápidos para reagir, sempre dão um jeito de virar a situação em benefício próprio.\n\nOs hobbits se instalam em colinas onduladas. Guardam os alimentos no ponto mais alto, seguidos pelas moradias e pelos mercados. O descarte de resíduos fica no ponto mais baixo. Essa disposição reduz os danos de enchentes e ajuda a manter a temperatura agradável o ano inteiro.",
			en: "Halflings are plucky, hill-dwelling folk of the shire. They are known to live life to the fullest, rise to any challenge, and bask even in their failures. They are fearless, quick to respond, and always capable of turning things to their advantage.\n\nHalflings settle on rolling hills, with food at the highest elevation, then homes, markets, and finally waste management at the lowest. It helps reduce the damage of floods, and keeps temperatures comfortable all year.",
		} },
	),
	ancestry(25, 'draken', glossary.people.draken, 'Draken', 'Criptídeo', [
		[
			'breath-attack',
			'Sopro',
			'Breath Attack',
			`Para preparar o ${titleCase(traitTitles['breath-attack'])}, gaste uma Ação. Em um turno posterior da mesma cena, você pode gastar uma Ação ou abrir mão do Movimento para exalar energia em um cone de 15 pés, causando 2d6! de dano. Use um Teste de Resistência de Fortitude ou de Vontade.`,
		],
		['scale', 'Escamas', 'Scale', 'Você tem +1 de Armadura.'],
		[
			'draconic-resilience',
			'Resiliência dracônica',
			'Draconic Resilience',
			'Você sofre metade do dano, arredondada para baixo, de um tipo à sua escolha entre ácido, frio, fogo e choque.',
		],
	], { armorBonus: 1, description: {
		pt: "Parecidos com dragões humanoides, os draconatos são parentes dos dragões temíveis das lendas. Suas escamas têm muitas cores vivas, suas bocas abrigam presas que muitas vezes fecham como uma tenaz serrilhada e seus dedos lembram as garras dos dragões.",
		en: "Resembling humanoid dragons, Draken are relatives of the terrifying dragons of legend. Their scales come in a variety of brilliant colors, their maws house fanged teeth that often serve as a serrated clamp, and their fingers resemble the talonlike claws of dragons.",
	} }),
	ancestry(
		26,
		'goblin',
		'Goblin',
		'Goblin',
		'Criptídeo',
		[
			[
				'darksight',
				'Visão no escuro',
				'Darksight',
				`Você ganha a habilidade ${titleCase(perkTitles.infravision)}.`,
			],
			[
				'nimble',
				'Ágil',
				'Nimble',
				`Você ganha a habilidade ${titleCase(perkTitles.skirmisher)} e ignora Desvantagem nos Testes de Resistência de Reflexo.`,
			],
			[
				'scavenger',
				'Catador',
				'Scavenger',
				'Você tem Vantagem nos Testes de Resistência contra ficar Enjoado.',
			],
		],
		{ perks: ['infravision', 'skirmisher'], description: {
			pt: "Arruaceiros que se deleitam com o caos, os goblins são humanoides de baixa estatura, geralmente de pele verde, amarela, cinza ou azulada. Esse gosto instintivo pela desordem costuma colocá-los em conflito com os costumes e as leis de outras sociedades, mas o engenho dos goblins pode ser indispensável.",
			en: "Havoc-wagers known to delight in chaos, goblins are smaller humanoids of a typically green, yellow, grey, or bluish skin color. This instinctual delight for chaos often puts them at-odds with the codes and laws of other societies, but goblin ingenuity can be an indispensable asset.",
		} },
	),
	ancestry(
		26,
		'orc',
		'Orc',
		'Orc',
		'Criptídeo',
		[
			[
				'darksight',
				'Visão no escuro',
				'Darksight',
				`Você ganha a habilidade ${titleCase(perkTitles.infravision)}.`,
			],
			[
				'beefy',
				'Parrudo',
				'Beefy',
				`Você ganha ${titleCase(perkTitles.bully)} ou ${titleCase(perkTitles['pack-mule'])}, à sua escolha. Esta concessão dispensa os pré-requisitos da habilidade.`,
			],
			[
				'hulking',
				'Colossal',
				'Hulking',
				'Para Agarrar e Empurrar, você conta como uma categoria de tamanho maior.',
			],
		],
		{ perks: ['infravision'], perkGrantChoices: ['bully', 'pack-mule'], description: {
			pt: "Os orcs são seres noturnos mutantes de aparência variada. Alguns têm focinho e presas, outros têm pelos e chifres ou pele calejada e verde-azulada. Costumam se estabelecer em tribos unidas onde prevalece a lei do mais forte. Há relatos de orcs que se tornaram comandantes de bandos guerreiros de goblins.",
			en: "Orcs are mutant nightkin that take on a variety of appearances; some with snouts and tusks, or fur and horns, or those with calloused and verdigris skin. They typically settle in close-knit tribes where “might is right”, and have been known to establish themselves as commanders over goblin warbands.",
		} },
	),
	kindled('water-kindled', glossary.people['water-kindled'], 'Water Kindled', 'com a água', 'Water', 'aqua', 'Aqua', [
		['aquatic', 'Aquático', 'Aquatic', 'Você tem Natação e pode respirar no ar e na água.',
			'You have Swim and can breathe air and water.'],
	], { movement: ['swim'] }),
	kindled('flame-kindled', glossary.people['flame-kindled'], 'Flame Kindled', 'com o fogo', 'Fire', 'burn', 'Burn', [
		elementalForm('flame-form', 'Forma flamejante', 'Flame Form', 'fogo', 'Fire'),
	], { damageReduction: 'Fogo' }),
	kindled('frost-kindled', glossary.people['frost-kindled'], 'Frost Kindled', 'com o gelo', 'Ice', 'freeze', 'Freeze', [
		elementalForm('frost-form', 'Forma glacial', 'Frost Form', 'frio', 'Cold'),
	], { damageReduction: 'Frio' }),
	kindled('spark-kindled', glossary.people['spark-kindled'], 'Spark Kindled', 'com a eletricidade', 'Shock', 'zap', 'Zap', [
		elementalForm('lightning-form', 'Forma elétrica', 'Lightning Form', 'choque', 'Shock'),
	], { damageReduction: 'Choque' }),
	kindled('acid-kindled', glossary.people['acid-kindled'], 'Acid Kindled', 'com o ácido', 'Acid', 'goop', 'Goop', [
		['amorphous', 'Amorfo', 'Amorphous', 'Você pode se mover pelo espaço de outros Seres e se espremer por espaços apertados sem prejudicar seu Movimento.',
			'You can Move through the space of other Beings and squeezing doesn’t impede your Move.'],
		elementalForm('corrosive-form', 'Forma corrosiva', 'Corrosive Form', 'ácido', 'Acid'),
	], { damageReduction: 'Ácido' }),
	kindled('air-kindled', glossary.people['air-kindled'], 'Air Kindled', 'com o ar', 'Air', 'gust', 'Gust', [
		['jetstream', 'Corrente de ar', 'Jetstream', `Enquanto não estiver Incapacitado, você fica sob o efeito do feitiço ${titleCase(spellTitles.levitate)}.`,
			'While you aren’t Incapacitated, you are under the effects of the Levitate Spell.'],
	]),
	previewAncestry('lepus', 'Lepus', 'Lepus', 'Fera', [
		['jumper', 'Salto longo', 'Jumper', 'Ao Saltar, você pode percorrer 5 pés a mais na horizontal ou na vertical.',
			'You can leap an extra 5 feet horizontally or vertically when you Jump.'],
		['spry', 'Arranque', 'Spry', 'Sua Velocidade dobra na primeira Rodada do combate.',
			'Your Speed is doubled during the first Round of Combat.'],
		swift,
	], { speedBonusFeet: 5, description: {
		pt: 'Os lepus são um povo-coelho que vive em tocas. Ágeis e velozes, dão saltos impressionantes tanto em distância quanto em altura e são especialmente rápidos na primeira rodada de um combate.',
		en: 'Lepus are rabbitfolk of the warren, known for their dramatic jumps and dazzling speed. They can leap farther or higher than other folk and are especially quick in the opening round of a fight.',
	} }),
	previewAncestry('kobold', 'Kobold', 'Kobold', 'Criptídeo (Dragão)', [
		previewDarksight,
		['pack-instincts', 'Instinto de matilha', 'Pack Instincts', 'Alvos Próximos aos seus Aliados ficam Vulneráveis aos seus Ataques.',
			'Targets Close to your Allies are Vulnerable to your Attacks.'],
		['trap-craft', 'Armadilheiro', 'Trap Craft',
			'Você tem treino em Ofício. Pode dedicar uma Cena para fabricar qualquer item que custe até 1 ouro usando só 5 pratas em materiais. O item quebra no primeiro uso.',
			'You are Trained in Craft and can spend a Scene to Craft any Item worth 1g or less with only 5s of materials. Items created this way break after their first use.'],
	], { darksight: true, trainings: ['craft'], description: {
		pt: 'Os kobolds são criptídeos dracônicos com visão no escuro. Hábeis no Ofício, fabricam itens com poucos materiais. Em combate, seus ataques são mais perigosos contra alvos próximos a seus aliados.',
		en: 'Kobolds are Wyrm cryptids with Darksight. Skilled at Craft, they make items from little material. They fight as a pack and take advantage when their targets are close to their allies.',
	} }),
	previewAncestry('harpy', 'Harpia', 'Harpy', 'Criptídeo', [
		['harpy-flight', 'Voo de harpia', 'Harpy Flight',
			'Com os braços livres e no máximo metade dos Espaços do Inventário ocupados, você pode usar uma Ação e iniciar a Concentração para ganhar Voo até parar de se Concentrar nesta habilidade.',
			'While your arms are free and your Slots are no more than half occupied, you can use an Action and begin Focusing to gain Fly until your Focus on this Ability ends.'],
		['enthralling-song', 'Canto enfeitiçante', 'Enthralling Song',
			`Sua voz conta como um Foco para Conjurar. Você também conhece o feitiço ${titleCase(spellTitles.charm)} e pode Conjurá-lo com uma perícia de sua escolha.`,
			'Your voice counts as a Trinket for Casting. You also know the Charm Spell, and can Cast it with a Skill of your choice.'],
	], { innateCasting: { spell: 'charm', chooseSkill: true, voiceTrinket: true }, description: {
		pt: 'As harpias têm corpo de ave e rosto humano. Nascem em ninhos nas árvores mais altas das montanhas e usam seu canto para atrair presas à beira de precipícios.',
		en: 'Born in nests in the tallest trees of the highest mountains, harpies are avian creatures with human-like faces. They have an innate ability to lure in others, which has been used to draw their prey off cliffs and mountains.',
	} }),
	previewAncestry('grimalkin', 'Grimalkin', 'Grimalkin', 'Humanoide', [
		['grimalkin-claws', 'Garras', 'Claws', 'Você tem Escalada.', 'You have Climb.'],
		previewDarksight,
		['righting-reflex', 'Sempre de pé', 'Righting Reflex', `Você ganha a habilidade ${titleCase(perkTitles['cat-like-reflexes'])}.`, 'You gain the Cat-Like Reflexes Perk.'],
	], { movement: ['climb'], darksight: true, perks: ['cat-like-reflexes'], description: {
		pt: 'Humanoides felinos com laços tão estreitos com o povo feérico que alguns são feéricos e têm traços sobrenaturais discretos.',
		en: 'Catlike humanoids who often have ties to the fae. The tie can be so tight that Grimalkin may be fae themselves, with slight supernatural features that distinguish them from common catfolk.',
	} }),
	previewAncestry('golem', 'Golem', 'Golem', 'Artificial', [
		['antimagic-susceptible', 'Suscetível à antimagia', 'Antimagic Susceptible',
			'Se falhar em um teste contra um efeito antimagia, você fica Atordoado (Cd4).',
			'If you fail a Check against an antimagical effect, you are Dazed (Cd4).'],
		['false-life', 'Vida artificial', 'False Life',
			'Você não precisa respirar e não ganha Fadiga por falta de comida ou água.',
			'You don’t need to breathe and don’t gain Fatigue from going without food or water.'],
		['constructed-body', 'Corpo construído', 'Constructed Body', 'Você é Imune a veneno e recebe +1 de Armadura.',
			'You are Immune to Poison and have a +1 bonus to Armor Rating.'],
	], { armorBonus: 1, damageImmunities: ['Veneno'], description: {
		pt: 'Golems são seres corpulentos de madeira, metal ou pedra que ganharam consciência por magia ou fenômenos incomuns. Arcanistas costumam criá-los para proteger, servir ou fazer companhia.',
		en: 'Crafted beings granted sentience through anomalous or magical means, golems are hulking creatures of wood, metal and stone. Arcanists often create them for protection, servitude and companionship.',
	} }),
	previewAncestry('fiend', glossary.people.fiend, 'Fiend', 'Extraplanar (Infernal)', [
		previewDarksight,
		['abyssal-magics', 'Magia abissal', 'Abyssal Magics',
			`Escolha um feitiço entre ${titleCase(spellTitles.burn)}, ${titleCase(spellTitles.frostburn)} e ${titleCase(spellTitles.gas)}. Você o conhece e pode Conjurá-lo com uma perícia de sua escolha e desconto de 1 Mana na Forma de Entrega.`,
			'You know either the Burn, Frostburn, or Gas Spell, and can Cast it with a Skill of your choice with a 1 Mana discount on its Delivery.'],
		['devilish-resilience', 'Resistência diabólica', 'Devilish Resilience',
			'Reduza todo dano do mesmo tipo que o feitiço escolhido em Magia abissal pela metade do seu nível, arredondada para cima.',
			'Reduce all damage you take of the same type as the Spell chosen for Abyssal Magics by half your Level, rounded up.'],
	], { darksight: true, innateCasting: { spell: ['burn', 'frostburn', 'gas'], chooseSkill: true, deliveryDiscount: 1 },
		damageReduction: 'innate-spell', description: {
			pt: 'Descendem das criaturas do Inferno. A origem aparece em traços como chifres, pele de cor intensa ou cauda diabólica.',
			en: 'Descendants of the Hellspawn of the Infernal, Fiends have easy tells like horns, saturated skin tones or devilish tails.',
		} }),
	previewAncestry('changeling', 'Dúplice', 'Changeling', 'Feérico', [
		['beguiler', 'Lábia', 'Beguiler', 'Você tem treino em Influência e Vantagem nos testes para convencer outros Seres de que você é um Aliado deles.',
			'You are Trained in Influence and have Favor on Checks to convince other Beings you are their Ally.'],
		['doppelgang', 'Tomar a forma', 'Doppelgang',
			'Use sua Ação ou abra mão do Movimento para assumir a forma de um Humanoide com a aparência que escolher enquanto mantiver Concentração nesta habilidade ancestral. Seu equipamento e suas habilidades permanecem os mesmos.',
			'You can use your Action or skip your Move to assume the form of a Humanlike of any appearance you choose while you Focus on this Trait. Doing so does not transform your Equipment or change your Abilities.'],
	], { trainings: ['influence'], description: {
		pt: 'Assim como um rio esculpe a rocha, as linhas de energia alteram o ambiente e os seres que nele surgem. É dessa influência que nascem os dúplices.',
		en: 'Leylines warp the environment like a river eroding rock, and the creatures that originate from these areas are warped by their influence. Such is the changeling.',
	} }),
	previewAncestry('centaur', 'Centauro', 'Centaur', 'Feérico', [
		['burden-bearer', 'Porte de carga', 'Burden Bearer',
			'Você tem +2 Espaços. Seres do seu tamanho ou menores podem usar você como Montaria. O Inventário deles não conta nos seus Espaços enquanto estiverem montados.',
			'You have +2 Slots, and Beings that are your size or smaller can ride you as a Mount. Their Inventory doesn’t count toward your total Slots while they Mount you.'],
		['one-with-nature', 'Em sintonia com a natureza', 'One with Nature', 'Escolha o treino em Medicina, Sobrevivência ou Pontaria.',
			'You are Trained in either Medicine, Survival, or Ranged.'],
		swift,
	], { slotsBonus: 2, speedBonusFeet: 5, trainingsChoice: ['medicine', 'survival', 'ranged'], description: {
		pt: 'Centauros são humanoides da cintura para cima e têm corpo de cavalo abaixo dela. Vivem principalmente nas florestas e alguns viajam para ensinar nas cidades.',
		en: 'Centaurs are humanoid from the waist up and have the four legs of a horse below. They typically dwell in forests, but some venture out to teach in civilization.',
	} }),
].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

const heroClass = (
	page: number,
	id: string,
	name: string,
	original: string,
	trainings: string[],
	recommended: string[],
	texts: Text[],
	options: Partial<
		Pick<
			HeroClass,
			'perks' | 'perkChoice' | 'casting' | 'formulae' | 'slotsBonus' | 'extraTrainings' | 'spellbookPreview'
		>
	> = {},
): HeroClass => ({
	id,
	name,
	original,
	page,
	trainings,
	recommended,
	features: texts.map((entry) => feature(page, entry, classFeatureTitles)),
	...options,
});

export const classes: HeroClass[] = [
	heroClass(
		29,
		'alchemist',
		'Alquimista',
		'Alchemist',
		['arcana', 'craft', 'medicine'],
		['alchemist', 'assassin'],
		[
			[
				'alchemy',
				'Alquimia',
				'Alchemy',
				'Escolha quatro fórmulas de itens alquímicos com valor de até 50 pratas por nível do personagem. Aprenda mais uma a cada 3 níveis. Para fabricar uma fórmula conhecida, basta gastar 5 pratas em materiais e ter ferramentas de alquimia na carga.',
			],
			[
				'catalyze',
				'Catalisar',
				'Catalyze',
				`Você ganha a habilidade ${titleCase(perkTitles['deft-hands'])}. Pode fabricar itens alquímicos com a Ação Usar. Fabricar com uma Ação não conta como passar uma Jornada nessa atividade.`,
			],
		],
		{ perks: ['deft-hands'], formulae: { count: 4, maxSilver: 50 } },
	),
	heroClass(
		31,
		'barbarian',
		'Bárbaro',
		'Barbarian',
		['melee', 'survival'],
		['gladiator', 'warrior'],
		[
			[
				'rage',
				'Fúria',
				'Rage',
				'Você pode entrar em Fúria quando atacar um inimigo ou sofrer dano.\n\nEnquanto estiver Em Fúria, aumente em uma categoria os dados de dano dos seus ataques. Se estiver sem armadura ou usando armadura leve, reduza em 1 o dano recebido por dado de dano.\n\nA Fúria termina se, ao fim do seu Turno, você não tiver atacado um inimigo nem sofrido dano desde o seu último Turno.',
			],
			[
				'wrath',
				'Ira',
				'Wrath',
				"Você ganha a habilidade Superar limites e pode usá-la a qualquer momento enquanto estiver Em Fúria. A Fadiga não impede que você use Correr ou Superar limites.",
			],
		],
		{ perks: ['limit-break'] },
	),
	heroClass(
		33,
		'bard',
		'Bardo',
		'Bard',
		['finesse', 'influence', 'performance'],
		['musician'],
		[
			[
				'virtuoso',
				'Virtuose',
				'Virtuoso',
				'Gaste uma Ação ou abra mão do Movimento para escolher um benefício e fazer um teste de Atuação. Se passar, seu grupo recebe o benefício nesta rodada. Inspiração: bônus de d6 em rolagens de cura. Resolução: Vantagem nos Testes de Resistência. Valor: Vantagem nos Testes de ataque e Conjuração.',
			],
			[
				'well-versed',
				'Versado',
				'Well-Versed',
				'Você ignora os pré-requisitos de valor mínimo de atributo das habilidades gerais e ganha uma habilidade de sua escolha. Os demais pré-requisitos continuam valendo.',
			],
		],
		{ perkChoice: 'bard' },
	),
	heroClass(0, 'jester', 'Arlequim', 'Jester', ['finesse', 'performance'], ['courtesan', 'conman', 'charlatan'], [
		['jester-hybrid', 'Arquétipo Híbrido', 'Archetype: Hybrid', 'Use seu nível de Arlequim para as habilidades que recebe do Bardo e do Ladino.',
			'Use your Jester Level for Features gained from Bard and Rogue.'],
		['jester-sickle-and-lute', 'Foice e Alaúde', 'Sickle & Lute', 'Escolha Virtuoso, do Bardo, ou Ataque Furtivo, do Ladino. No nível 6, você ganha a outra habilidade.',
			'Choose the Bard’s Virtuoso or the Rogue’s Sneak Attack. Gain the other Feature at Level 6.'],
		['jester-mockery', 'Zombaria', 'Mockery', 'Você ganha a habilidade Provocador. Pode usar seu efeito abrindo mão do Movimento e afetar todos os seres Próximos à sua escolha que possam ouvir ou ver você.',
			'You gain Provoker. You may skip your Move to use it and choose all Near Beings who can see or hear you.'],
	], { spellbookPreview: true, extraTrainings: 2, perks: ['provoker'] }),
	heroClass(
		35,
		'dancer',
		'Dançarino',
		'Dancer',
		['finesse', 'performance'],
		['courtesan', 'musician'],
		[
			[
				'step-up',
				'Passo à frente',
				'Step Up',
				'Uma vez por rodada, quando se move, você pode fazer um teste de Acuidade. Se passar, outro ser à sua escolha que possa vê-lo pode realizar imediatamente uma Ação extra.',
			],
			[
				'footloose',
				'Pés livres',
				'Footloose',
				`Você ganha a habilidade ${titleCase(perkTitles['fallaway-reverse'])}. Ao fazer um Teste de Resistência de Reflexo, role dois d20 e use o resultado maior.`,
			],
		],
		{ perks: ['fallaway-reverse'] },
	),
	heroClass(
		37,
		'druid',
		'Druida',
		'Druid',
		['mysticism', 'survival'],
		['hermit'],
		[
			[
				'primal-mystic',
				'Místico primal',
				'Primal Mystic',
				`Conjure com Sobrevivência. Aprenda dois feitiços, um deles obrigatoriamente ${titleCase(spellTitles.polymorph)}. Sua Mana máxima é 2 no nível 1 (duas vezes seu nível), e seu limite de Conjuração é 2 (1 mais metade do seu nível, arredondada para cima).`,
			],
			[
				'feral-shift',
				'Mudança feral',
				'Feral Shift',
				`Você ganha a habilidade ${titleCase(perkTitles.shapechanger)}. Ao Conjurar ${titleCase(spellTitles.polymorph)} sobre si, você também pode realizar uma Ação da fera.`,
			],
		],
		{
			perks: ['shapechanger'],
			casting: {
				skill: 'survival',
				spells: 2,
				mana: 2,
				castMax: 2,
				requiredSpell: 'polymorph',
			},
		},
	),
	heroClass(
		39,
		'fighter',
		'Guerreiro',
		'Fighter',
		['melee', 'ranged'],
		['gladiator', 'knight', 'warrior', 'watchman'],
		[
			[
				'fighting-style',
				'Estilo de combate',
				'Fighting Style',
				'Você ganha uma habilidade que tenha como pré-requisito treinamento em Briga, Acuidade, Armas Brancas ou Pontaria. Cumpra um desses requisitos de treinamento e ignore os demais pré-requisitos da habilidade.',
			],
			[
				'momentum',
				'Ímpeto',
				'Momentum',
				'Se passar em um Teste de Resistência contra um ataque inimigo ou reduzir o dano dele a 0, seu próximo ataque até o fim do seu turno tem Vantagem.',
			],
		],
		{ perkChoice: 'fighter' },
	),
	heroClass(
		41,
		'gunslinger',
		'Pistoleiro',
		'Gunslinger',
		['detect', 'ranged'],
		['bounty-hunter', 'tinker'],
		[
			[
				'deadeye',
				'Mira letal',
				'Deadeye',
				"Quando fizer um ataque à distância, reduza em 1 o resultado necessário no d20 para obter um crítico nos seus ataques à distância seguintes. A redução acumula até três vezes. Zere os acúmulos ao fim do seu turno se você não tiver acertado um ataque à distância nesse turno.",
			],
			[
				'shooting-irons',
				'Armas em punho',
				'Shooting Irons',
				`Você ganha a habilidade ${titleCase(perkTitles['quick-draw'])}. Uma vez por rodada, pode responder a um ataque que acertaria com um ataque à distância. Se passar no teste, reduza o dano do ataque do alvo pelo dano do seu próprio ataque.`,
			],
		],
		{ perks: ['quick-draw'] },
	),
	heroClass(
		43,
		'hunter',
		'Caçador',
		'Hunter',
		['melee', 'ranged', 'survival'],
		['scout', 'warrior'],
		[
			[
				'hunters-mark',
				'Marca do caçador',
				'Hunter’s Mark',
				'Ao atacar um alvo ou abrir mão do Movimento, você pode declará-lo sua Marca até declarar uma nova. Contra sua Marca, armas com a propriedade Afiada ou Brutal também recebem a outra propriedade e você causa um crítico se um bônus elevar o resultado acima da sua faixa de crítico. Em testes para rastrear a Marca, role dois d20 e use o maior.',
			],
			[
				'survivalist',
				'Sobrevivencialista',
				'Survivalist',
				'Você ganha uma habilidade que exija treinamento em Sobrevivência, ignorando os demais pré-requisitos. Você tem Vantagem nos testes de rastrear, navegar e resistir a temperaturas extremas. Pode coletar ao viajar em ritmo normal.',
			],
		],
		{ perkChoice: 'hunter' },
	),
	heroClass(
		45,
		'luminary',
		glossary.people.luminary,
		'Luminary',
		['influence', 'mysticism'],
		['devout'],
		[
			[
				'theurgy',
				'Teurgia',
				'Theurgy',
				`Conjure com Misticismo. Aprenda quatro feitiços, um deles obrigatoriamente ${titleCase(spellTitles.life)}. Sua Mana máxima é 4 no nível 1 (quatro vezes seu nível), e seu limite de Conjuração é 3 (2 mais seu nível).`,
			],
			[
				'radiant-healer',
				'Cura radiante',
				'Radiant Healer',
				`Você ganha a habilidade ${titleCase(perkTitles['assured-healer'])}. Além disso, as rolagens de cura dos seus feitiços também podem explodir no maior resultado do dado.`,
			],
		],
		{
			perks: ['assured-healer'],
			casting: {
				skill: 'mysticism',
				spells: 4,
				mana: 4,
				castMax: 3,
				requiredSpell: 'life',
			},
		},
	),
	heroClass(
		47,
		'magus',
		glossary.people.magus,
		'Magus',
		['arcana', 'melee'],
		['knight', 'gladiator', 'warrior'],
		[
			[
				'arcanum',
				'Arcano',
				'Arcanum',
				`Você ganha a habilidade ${titleCase(perkTitles.gish)} e Conjura com Arcanismo. Aprenda dois feitiços, um deles obrigatoriamente com base de dano. Sua Mana máxima é 2 no nível 1 (duas vezes seu nível), e seu limite de Conjuração é 2 (1 mais metade do seu nível, arredondada para cima).`,
			],
			[
				'enspell',
				'Enfeitiçar',
				'Enspell',
				'Você pode manter uma Conjuração de Imbuir continuamente na sua arma e pode abrir mão do Movimento para trocar o feitiço.',
			],
		],
		{
			perks: ['gish'],
			casting: {
				skill: 'arcana',
				spells: 2,
				mana: 2,
				castMax: 2,
				damageBase: true,
			},
		},
	),
	heroClass(
		49,
		'merchant',
		'Mercador',
		'Merchant',
		['craft', 'finesse', 'influence'],
		['blacksmith', 'cook', 'tinker'],
		[
			[
				'deep-pockets',
				'Bolsos fundos',
				'Deep Pockets',
				`Você ganha a habilidade ${titleCase(perkTitles['deft-hands'])} e recebe 2 espaços extras para itens no nível 1.`,
			],
			[
				'gold-sink',
				'Transmutação mercantil',
				'Gold Sink',
				'Com a Ação Usar, coloque itens que não sejam Relíquias Lendárias dentro de um recipiente. Escolha um item de valor igual ou menor que o valor total dos itens depositados. O item escolhido surge no lugar dos originais. Se o valor do item escolhido exceder 1 ouro, gaste 1 ponto de Sorte.',
			],
		],
		{ perks: ['deft-hands'], slotsBonus: 2 },
	),
	heroClass(
		51,
		'pugilist',
		'Pugilista',
		'Pugilist',
		['brawl', 'influence'],
		['brawler', 'monk'],
		[
			[
				'fisticuffs',
				'Punhos prontos',
				'Fisticuffs',
				"Você ganha a habilidade Punhos de ferro. Seus ataques de Briga têm a propriedade Brutal. Ao resolver um dado de dano de um desses ataques, aumente em uma categoria os seus dados de dano de Briga seguintes até o início do seu turno, ou Agarre ou Empurre o alvo, se puder.",
			],
			[
				'rope-a-dope',
				'Jogo de cordas',
				'Rope-a-Dope',
				"Se não sofrer dano de um ataque de um inimigo Imediato, você pode fazer imediatamente um ataque de Briga ou mover-se 5 pés sem gastar Velocidade.",
			],
		],
		{ perks: ['dusted-knuckle'] },
	),
	heroClass(
		53,
		'revelator',
		glossary.people.revelator,
		'Revelator',
		['leadership', 'melee'],
		['knight', 'warrior'],
		[
			[
				'righteous',
				'Justo',
				'Righteous',
				`Você ganha a habilidade ${titleCase(perkTitles.gish)} e Conjura com Liderança. Aprenda dois feitiços, um deles obrigatoriamente com base de dano. Sua Mana máxima é 2 no nível 1 (duas vezes seu nível), e seu limite de Conjuração é 2 (1 mais metade do seu nível, arredondada para cima).`,
			],
			[
				'nimbus',
				'Nimbo',
				'Nimbus',
				'Você pode manter uma Conjuração de Imbuir continuamente na sua arma e tem desconto de 1 Mana na Forma de Entrega Aura.',
			],
		],
		{
			perks: ['gish'],
			casting: {
				skill: 'leadership',
				spells: 2,
				mana: 2,
				castMax: 2,
				damageBase: true,
			},
		},
	),
	heroClass(
		55,
		'rogue',
		'Ladino',
		'Rogue',
		['ranged', 'finesse', 'sneak'],
		['assassin', 'conman', 'investigator', 'scout'],
		[
			[
				'sneak-attack',
				'Ataque furtivo',
				'Sneak Attack',
				"A primeira vez em cada turno que acertar um ataque com Vantagem usando uma arma de Acuidade, Afiada ou à distância, role um número de d4 de dano extra igual ao seu nível dividido por 3, arredondado para cima. O ataque ignora 1 ponto de Armadura por dado extra.",
			],
			[
				'infiltrator',
				'Infiltrador',
				'Infiltrator',
				`Você ganha a habilidade ${titleCase(perkTitles.resourceful)} e tem Vantagem nos testes para preparar uma emboscada e contra armadilhas das quais tem conhecimento.`,
			],
		],
		{ perks: ['resourceful'] },
	),
	heroClass(
		57,
		'sorcerer',
		'Feiticeiro',
		'Sorcerer',
		['arcana', 'influence'],
		['mage', 'occultist'],
		[
			[
				'glamour',
				'Encanto inato',
				'Glamour',
				'Conjure com Influência. Aprenda quatro feitiços. Sua Mana máxima é 4 no nível 1 (quatro vezes seu nível), e seu limite de Conjuração é 3 (2 mais seu nível).',
			],
			[
				'tap',
				'Drenagem vital',
				'Tap',
				`Você ganha a habilidade ${titleCase(perkTitles['vehement-magic'])}. Pode gastar PV como Mana, reduzindo também seus PV máximos pelo mesmo valor até Descansar. Se morrer por essa redução, a Conjuração ainda é resolvida e seu corpo é vaporizado.`,
			],
		],
		{
			perks: ['vehement-magic'],
			casting: { skill: 'influence', spells: 4, mana: 4, castMax: 3 },
		},
	),
	heroClass(
		59,
		'vanguard',
		'Vanguarda',
		'Vanguard',
		['brawl', 'melee'],
		['sentinel'],
		[
			[
				'crowd-control',
				'Controle de multidão',
				'Crowd Control',
				'Sem gastar Ação, tente Empurrar um alvo Imediato quando ele se mover para perto o bastante para ficar Imediato a você ou quando você rolar um dado de dano de uma arma com Defesa. No mesmo turno, você pode mover-se enquanto empurra esses alvos à sua frente. Se empurrar um alvo para um espaço ocupado, o alvo e o ocupante sofrem o dano da sua arma.',
			],
			[
				'stalwart',
				'Baluarte',
				'Stalwart',
				`Você ganha a habilidade ${titleCase(perkTitles.protector)}. Quando faz a Ação Preparar, pode usar a Ação ou o Movimento preparado até o fim do seu próximo turno.`,
			],
		],
		{ perks: ['protector'] },
	),
	heroClass(
		61,
		'witch',
		'Bruxa',
		'Witch',
		['craft', 'mysticism'],
		['fortune-teller', 'mage'],
		[
			[
				'occultist',
				'Ocultista',
				'Occultist',
				'Ganhe uma habilidade com o pré-requisito de treinamento em Misticismo, cumprindo os demais requisitos da habilidade. Conjure com Misticismo. Aprenda quatro feitiços. Sua Mana máxima é 4 no nível 1 (quatro vezes seu nível), e seu limite de Conjuração é 3 (2 mais seu nível).',
			],
			[
				'hex',
				'Maldição',
				'Hex',
				'Quando o efeito de um feitiço seu afeta inimigos, você pode amaldiçoar um dos inimigos visados. O efeito fica ativo continuamente sem manter Concentração até você amaldiçoar um novo alvo, encerrar o efeito ou morrer.',
			],
		],
		{
			perkChoice: 'witch',
			casting: { skill: 'mysticism', spells: 4, mana: 4, castMax: 3 },
		},
	),
	heroClass(
		63,
		'wizard',
		'Mago',
		'Wizard',
		['arcana', 'craft', 'mysticism'],
		['astronomer', 'mage'],
		[
			[
				'spellcaster',
				'Conjurador',
				'Spellcaster',
				'Conjure com Arcanismo. Aprenda quatro feitiços. Sua Mana máxima é 4 no nível 1 (quatro vezes seu nível), e seu limite de Conjuração é 3 (2 mais seu nível).',
			],
			[
				'page-master',
				'Mestre das páginas',
				'Page Master',
				`Você ganha a habilidade ${titleCase(perkTitles.bookworm)}. Pode gastar um Dado de Estudo para aprender um feitiço pela Jornada.`,
			],
		],
		{
			perks: ['bookworm'],
			casting: { skill: 'arcana', spells: 4, mana: 4, castMax: 3 },
		},
	),
];

const stat = (id: StatId, min: number): Requirement => ({
	kind: 'stat',
	stat: id,
	min,
});
const training = (...any: string[]): Requirement => ({ kind: 'training', any });
const spell = (...any: string[]): Requirement => ({ kind: 'spell', any });


const perk = (
	page: number,
	entry: Text,
	requires: Requirement[],
	repeat?: Perk['repeat'],
	choice?: Perk['choice'],
): Perk => {
	const title = feature(page, entry, perkTitles);
	const former = formerPerkTitles[title.id];
	if (former) title.aliases = [...new Set([...(title.aliases ?? []), ...former])];
	return { ...title, requires, ...(repeat && { repeat }), ...(choice && { choice }),
		...(title.id === 'infesting-burst' && { homebrew: true }),
	};
};

export const perks: Perk[] = [
	{
		id: 'natural-instinct', name: 'Instinto Natural', original: 'Natural Instinct', page: 0, homebrew: true,
		requires: [training('survival'), stat('awareness', 4)],
		text: 'Ao fazer um Teste de perícia para obter informações a partir de sinais físicos ou naturais, como rastros, corpos, cheiros, animais ou o terreno, você pode gastar 1 Sorte para usar Sobrevivência no lugar da perícia original.',
		englishText: 'When making a Skill Check to learn something from physical or natural signs, such as tracks, bodies, smells, animals, or terrain, you may spend 1 Luck to use Survival instead of the original Skill.',
	},
	perk(
		64,
		[
			'abjurer',
			'Abjurador',
			'Abjurer',
			`Enquanto mantiver Concentração em ${titleCase(spellTitles.ward)} com outro ser como alvo, você também recebe os benefícios do feitiço.`,
		],
		[spell('ward')],
	),
	perk(
		64,
		[
			'advancement',
			'Aprimoramento',
			'Advancement',
			'Aumente um atributo de sua escolha em 1, até o máximo de 7. Você pode pegar essa habilidade mais de uma vez.',
		],
		[{ kind: 'chosen-stat' }],
		'unlimited',
		'attribute',
	),
	perk(
		64,
		[
			'akimbo-trigger',
			'Gatilhos duplos',
			'Akimbo Trigger',
			"Enquanto empunhar duas armas à distância de uma mão, ignore a Desvantagem que seus ataques à distância teriam por visar alvos Imediatos.",
		],
		[stat('awareness', 4), training('ranged')],
	),
	perk(
		64,
		[
			'ambusher',
			'Emboscador',
			'Ambusher',
			'Você tem Vantagem nos ataques que iniciam o combate e nos ataques contra seres que ainda não agiram nesse combate.',
		],
		[stat('awareness', 4), training('sneak')],
	),
	perk(
		64,
		[
			'animal-companion',
			'Companheiro animal',
			'Animal Companion',
			'Durante uma Jornada, dome e treine uma Fera não hostil com quantidade de DV igual ou inferior ao seu nível para que ela o acompanhe. Comande-a gastando sua Ação ou abrindo mão do Movimento. Sem comando, ela ataca seus inimigos por instinto. Ela usa sua perícia Sobrevivência nos testes. Você pode ter somente um companheiro assim por vez.',
		],
		[stat('presence', 4), training('leadership'), training('survival')],
	),
	perk(
		64,
		[
			'arcane-artisan',
			'Artesão arcano',
			'Arcane Artisan',
			'Ao fabricar, você pode complementar os materiais em 5 pratas por ponto de Mana gasto. Também pode realizar um ritual de 10 minutos para desmontar magicamente um item que não seja relíquia, ocupe até dois espaços e valha pelo menos 5 pratas. Toque-o durante todo o ritual. O item vira 5 pratas em materiais.',
		],
		[spell(), training('arcana'), training('craft')],
	),
	perk(
		64,
		[
			'archaeologist',
			'Arqueólogo',
			'Archaeologist',
			"Você tem Vantagem nos Testes de perícia e de Resistência contra armadilhas. Se for afetado por uma Relíquia Amaldiçoada, pode fazer um Teste de Resistência de Vontade para tentar quebrar imediatamente o controle da maldição sobre você.",
		],
		[stat('reason', 4), training('craft')],
	),
	perk(
		64,
		[
			'assured-healer',
			'Cura garantida',
			'Assured Healer',
			'As rolagens de cura dos seus feitiços explodem ao tirar 1.',
		],
		[spell('life', 'leech')],
	),
	perk(
		64,
		[
			'athame',
			'Adaga ritual',
			'Athame',
			"Faça um ritual com uma adaga para conceder a ela o poder de relíquia Lealdade, vincular-se a ela e usá-la como Foco. Você pode fazê-la voltar a você sem gastar Ação.",
		],
		[training('arcana', 'mysticism')],
	),
	perk(
		64,
		[
			'beat-rush',
			'Investida violenta',
			'Beat Rush',
			"Ao fazer a Ação Correr, você também pode fazer um ataque.",
		],
		[training('brawl', 'finesse', 'melee')],
	),
	perk(
		64,
		[
			'bookworm',
			'Rato de biblioteca',
			'Bookworm',
			'Você ganha um Dado de Estudo adicional quando Estuda. Cada Dado de Estudo é um d6 que você pode gastar para obter Vantagem em uma rolagem de d20 nas próximas quatro Jornadas. Você pode pegar essa habilidade mais de uma vez.',
		],
		[stat('reason', 4)],
		'unlimited',
	),
	perk(
		67,
		[
			'bravado',
			'Bravata',
			'Bravado',
			'Se o alvo Imediato do seu ataque não estiver Imediato a nenhum dos próprios aliados, ele conta como Flanqueado para os seus ataques. Aplique Vulnerável ao alvo para esses ataques e cause 2 de dano a mais ao acertar.',
		],
		[training('brawl', 'finesse', 'melee')],
	),
	perk(
		67,
		[
			'bully',
			'Brutamontes',
			'Bully',
			'Você tem Vantagem em testes para Agarrar ou Empurrar alvos menores. Pode usar um ser do seu tamanho ou menor como arma de Briga de duas mãos com Defesa e dano de 1d4. Ao acertar, cause esse dano ao alvo e ao ser usado como arma. Se reduzir dano com Defesa usando esse ser, ele ainda sofre o dano integral. Seus ataques com o ser mantêm o agarrão.',
		],
		[stat('might', 7), training('brawl')],
	),
	perk(
		67,
		[
			'cardistry',
			'Cartomagia',
			'Cardistry',
			'Você pode usar um baralho como Foco e atacar com as cartas usando sua perícia de Conjuração. As cartas atacam como adagas: alcance Imediato, empunhadura de uma mão, 1d4 de dano e propriedades Afiada e Arremessável. Elas são repostas magicamente depois de usadas.',
		],
		[spell(), stat('dexterity', 4)],
	),
	perk(
		67,
		[
			'cat-like-reflexes',
			'Reflexos felinos',
			'Cat-Like Reflexes',
			'Você sofre metade do dano de queda e pode se levantar gastando 5 pés de velocidade.',
		],
		[stat('dexterity', 4), training('finesse')],
	),
	perk(
		67,
		[
			'celestial-illuminator',
			'Iluminação celestial',
			'Celestial Illuminator',
			"Ao Conjurar Luz, escolha se ela emite luz solar ou a luz lunar do feitiço Luar. Você pode trocar essa escolha usando sua Ação ou abrindo mão do Movimento.",
		],
		[spell('light'), spell('moon')],
	),
	perk(
		67,
		[
			'climber',
			'Escalador',
			'Climber',
			'Você ganha Escalada. Ignore terreno difícil causado por escalada.',
		],
		[stat('dexterity', 4)],
	),
	perk(
		68,
		[
			'conjurer',
			'Invocador',
			'Conjurer',
			"Em um ritual de 10 minutos, escolha um Ser com DV iguais ou inferiores ao seu nível. Pode invocá-lo até repetir o ritual. Conjure e gaste Mana igual aos DV. Siga as regras de controle de Seres conjurados (p. 93). Comande-o usando sua Ação ou abrindo mão do Movimento. Ele usa sua perícia de Conjuração nos Testes de perícia e de Resistência. Mantenha Concentração e pague 1 Mana por turno para conservá-lo. Ele é banido se você interromper a Concentração ou se ele cair a 0 PV. Conjurá-lo novamente não restaura suas recargas nem seus usos limitados.",
		],
		[training('arcana', 'influence', 'mysticism')],
	),
	perk(
		68,
		[
			'cross-counter',
			'Revide cruzado',
			'Cross Counter',
			'Uma vez por rodada, você pode escolher falhar no Teste de Resistência de Reflexo contra o ataque de um ser Imediato para fazer um ataque contra ele.',
		],
		[stat('might', 7), training('brawl', 'melee')],
	),
	perk(
		68,
		[
			'cryptozoologist',
			'Criptozoólogo',
			'Cryptozoologist',
			"Escolha um tipo de Ser. Você pode gastar Dados de Estudo e somá-los ao dano causado contra esse tipo. Pode escolher este talento várias vezes para outros tipos de Ser.",
		],
		[stat('awareness', 4), training('mysticism'), training('survival')],
		'unlimited',
		'being-type',
	),
	perk(
		68,
		[
			'deft-hands',
			'Mãos hábeis',
			'Deft Hands',
			"Você pode abrir mão do Movimento para fazer a Ação Usar e pode atacar com armas improvisadas ou de Acuidade usando Ofício.",
		],
		[stat('dexterity', 4), training('craft'), training('finesse')],
	),
	perk(
		68,
		[
			'diplomat',
			'Diplomata',
			'Diplomat',
			"Ao passar em um teste de Liderança para negociar ou encerrar um combate, ganhe um Dado de Estudo.",
		],
		[stat('presence', 4), training('leadership')],
	),
	perk(
		68,
		[
			'drunken-master',
			'Mestre bêbado',
			'Drunken Master',
			'Você pode atacar com armas Improvisadas usando Briga ou Acuidade. Use o perfil de uma arma convencional comparável. A arma improvisada quebra em uma rolagem de dano de 1.',
		],
		[training('brawl', 'finesse')],
	),
	perk(
		68,
		[
			'dusted-knuckle',
			'Punhos de ferro',
			'Dusted Knuckle',
			"Você pode usar d4 para os dados de dano das suas armas de Briga. Esses dados explodem quando tiram 4.",
		],
		[stat('might', 4), training('brawl')],
	),
	perk(
		68,
		[
			'endless-stamina',
			'Vigor sem fim',
			'Endless Stamina',
			'A Fadiga não impede que você faça a Ação Correr. Uma vez por dia, você pode remover 1 ponto de Fadiga durante uma Pausa.',
		],
		[stat('might', 4), training('brawl')],
	),
	perk(
		68,
		[
			'esoteric-recall',
			'Memória esotérica',
			'Esoteric Recall',
			'Gaste uma Ação ou abra mão do Movimento para trocar um dos seus feitiços conhecidos. Para usar essa habilidade novamente, você precisa Descansar ou ganhar 1 ponto de Fadiga.',
		],
		[spell(), training('arcana', 'mysticism')],
	),
	perk(
		68,
		[
			'extrovert',
			'Extrovertido',
			'Extrovert',
			"Uma vez por Jornada, ganhe um Dado de Estudo ao conhecer uma pessoa amistosa pela primeira vez ou ao superar por 10 ou mais a dificuldade de um teste social de Influência.",
		],
		[stat('presence', 4), training('influence')],
	),
	perk(
		68,
		[
			'fallaway-reverse',
			'Contrapasso',
			'Fallaway Reverse',
			'Se tirar um crítico em um Teste de Resistência contra um ataque de Armas Brancas, o atacante fica Caído.',
		],
		[stat('dexterity', 4), training('finesse')],
	),
	perk(
		69,
		[
			'familiar',
			'Familiar',
			'Familiar',
			"Faça um ritual de 10 minutos para Conjurar um Ser Pequeno com 1 DV. Controle-o usando sua Ação ou abrindo mão do Movimento. Ele usa sua perícia de Conjuração para os testes. O familiar é banido se cair a 0 PV ou se você repetir o ritual.",
		],
		[spell(), training('arcana', 'mysticism')],
	),
	perk(
		69,
		[
			'fluid-motion',
			'Movimento fluido',
			'Fluid Motion',
			"A cada rodada, você pode caminhar sobre líquidos e paredes até gastar toda a sua Velocidade.",
		],
		[stat('dexterity', 7)],
	),
	perk(
		69,
		[
			'gish',
			'Lâmina arcana',
			'Gish',
			'Você pode usar armas como Focos de Conjuração.',
		],
		[spell()],
	),
	perk(
		69,
		[
			'grim-harvest',
			'Colheita sombria',
			'Grim Harvest',
			"Quando seus feitiços matarem inimigos que não sejam Artificiais nem Mortos-Vivos, recupere d6 PV.",
		],
		[spell('leech'), spell('raise')],
	),
	perk(
		69,
		[
			'harmonic-resonance',
			'Ressonância harmônica',
			'Harmonic Resonance',
			"Você pode usar um instrumento musical como Foco e Conjurar com Atuação. Ao usá-lo para Conjurar um feitiço sem causar dano, reduza em 1 Mana o custo da Forma de Entrega Aura ou Cone.",
		],
		[spell(), training('performance')],
	),
	perk(
		69,
		[
			'heavy-arms',
			'Armas pesadas',
			'Heavy Arms',
			'Uma vez por ataque, quando tirar 1 ou 2 em um dado de dano de uma arma empunhada com duas mãos, você pode rerrolá-lo. Se fizer um ataque de Armas Brancas com duas mãos e rolar 10 acima da sua dificuldade, pode Empurrar o alvo como parte do ataque.',
		],
		[stat('might', 7), training('melee')],
	),
	perk(
		69,
		[
			'heightened-cognition',
			'Cognição aguçada',
			'Heightened Cognition',
			'Você pode gastar um Dado de Estudo para passar em um Teste de Detecção, Misticismo ou Sobrevivência que tenha falhado.',
		],
		[stat('awareness', 7)],
	),
	perk(
		69,
		[
			'heightened-intellect',
			'Intelecto aguçado',
			'Heightened Intellect',
			'Você pode gastar um Dado de Estudo para passar em um Teste de Arcanismo, Ofício ou Medicina que tenha falhado.',
		],
		[stat('reason', 7)],
	),
	perk(
		69,
		[
			'heightened-magnetism',
			'Magnetismo aguçado',
			'Heightened Magnetism',
			'Você pode gastar 1 ponto de Sorte para passar em um teste de Influência, Liderança ou Atuação que tenha falhado.',
		],
		[stat('presence', 7)],
	),
	perk(
		69,
		[
			'ice-knife',
			'Lâmina de gelo',
			'Ice Knife',
			'Objetos de gelo que você cria com Congelar duram até 1 minuto sem exigir Concentração.',
		],
		[spell('freeze')],
	),
	perk(
		69,
		[
			'impersonator',
			'Imitador',
			'Impersonator',
			'Você pode imitar sem falhas a voz de qualquer humanoide que já tenha ouvido falar.',
		],
		[stat('presence', 4), training('influence')],
	),
	perk(
		69,
		[
			'infesting-burst',
			'Explosão infestante',
			'Infesting Burst',
			`Quando cria um Morto-vivo com ${titleCase(spellTitles.raise)}, você pode escolher reanimá-lo como Zumbi explosivo. Esse Morto-vivo Médio tem 3 DV, 13 PV, velocidade de 20 pés, Moral 12, Visão no escuro e Armadura 0. É imune a veneno e às condições Enfeitiçado, Confuso, Amedrontado, Enjoado e Sufocando. Explodir é uma Ação em Aura a alcance Próximo com Teste de Resistência de Reflexo que causa 7 (2d6) de dano. O alvo deve passar num Teste de Resistência de Fortitude ou fica Enjoado (dano Cd4). O zumbi morre ao explodir. Ele não pode se mover ou visar através de linhas de sal ou em áreas iluminadas pela luz solar. Sob o sol, fica Incapacitado e Em Chamas (d8). Seus PV não caem abaixo de 1, salvo por dano de um crítico, de uma fonte à qual tenha fraqueza ou sob luz solar. Consulte também as regras de ${titleCase(spellTitles.raise)}, como Fraqueza contra armas prateadas e o controle durante a Concentração.`,
		],
		[spell('raise')],
	),
	perk(
		69,
		[
			'infravision',
			'Infravisão',
			'Infravision',
			'Você consegue enxergar na escuridão.',
		],
		[stat('awareness', 4), training('detect')],
	),
	perk(
		69,
		[
			'inspiring-presence',
			'Presença inspiradora',
			'Inspiring Presence',
			"Uma vez por rodada, use sua Ação ou abra mão do Movimento para fazer um teste de Liderança. Se passar, reduza em um tamanho o dado de contagem regressiva de Em Fúria, Enfeitiçado, Confuso ou Amedrontado dos aliados que possam vê-lo ou ouvi-lo.",
		],
		[stat('presence', 4), training('leadership')],
	),
	perk(
		69,
		[
			'instant-weapon',
			'Arma instantânea',
			'Instant Weapon',
			'Quando cria uma arma com um feitiço, você pode fazer um ataque como parte da Ação.',
		],
		[{ kind: 'object-spell' }],
	),
	perk(
		69,
		[
			'knife-juggler',
			'Malabarista de facas',
			'Knife Juggler',
			"Suas armas Arremessáveis de uma mão ocupam 0 Espaços enquanto estiverem desequipadas. Atacar com elas a alcance Distante não impõe Desvantagem.",
		],
		[stat('dexterity', 4), training('finesse')],
	),
	perk(
		69,
		[
			'limit-break',
			'Ruptura de limite',
			'Limit Break',
			'Quando seus PV caírem abaixo da metade, se você estiver sem Fadiga, pode imediatamente fazer uma Ação e ganhar 1 ponto de Fadiga.',
		],
		[stat('might', 7)],
	),
	perk(
		70,
		[
			'magical-secret',
			'Segredo mágico',
			'Magical Secret',
			'Aprenda um feitiço de sua escolha. Ao Conjurá-lo, você pode usar Arcanismo, Influência ou Misticismo. Você pode pegar essa habilidade mais de uma vez.',
		],
		[training('arcana', 'influence', 'mysticism')],
		'unlimited',
		'spell',
	),
	perk(
		70,
		[
			'marksmanship',
			'Pontaria',
			'Marksmanship',
			'Os dados de dano das suas armas à distância aumentam uma categoria.',
		],
		[stat('awareness', 7), training('ranged')],
	),
	perk(
		70,
		[
			'master-artisan',
			'Mestre artesão',
			'Master Artisan',
			'Quando passa uma Jornada fabricando, ela conta como duas Jornadas de trabalho na fabricação do item.',
		],
		[stat('reason', 4), training('craft')],
	),
	perk(
		70,
		[
			'master-breaker',
			'Mestre arrombador',
			'Master Breaker',
			'Se falhar em um teste de Acuidade para abrir uma fechadura, sua gazua não quebra e você tem Vantagem nos Testes de Resistência contra armadilhas acionadas pela tentativa.',
		],
		[stat('dexterity', 4), training('finesse')],
	),
	perk(
		70,
		[
			'master-chef',
			'Mestre cozinheiro',
			'Master Chef',
			'Durante uma cena, use materiais no valor de 5 pratas para cozinhar 1d6+1 rações. Quem consumir uma durante uma Pausa recupera 1d6 PV. Depois de uma Jornada, elas funcionam como rações comuns.',
		],
		[stat('presence', 4), training('survival')],
	),
	perk(
		70,
		[
			'medic',
			'Socorrista',
			'Medic',
			"Use uma Ação para curar um Ser Imediato em 1d6 mais sua Percepção ou Razão, e remover Cego ou Enjoado. Durante o combate, passe em um teste de Medicina ou Sobrevivência. Um Ser curado não pode ser afetado por esta habilidade novamente por uma Jornada.",
		],
		[training('medicine', 'survival')],
	),
	perk(
		70,
		[
			'medium',
			'Médium',
			'Medium',
			'Faça um ritual de 10 minutos para fazer ao mestre até três perguntas que só possam ser respondidas com “sim” ou “não”. O mestre responde com a verdade. Depois desse ritual, complete uma missão antes de realizá-lo novamente.',
		],
		[stat('awareness', 4), training('mysticism')],
	),
	perk(
		70,
		[
			'mesmer',
			'Hipnotista',
			'Mesmer',
			'Quando superar por 10 ou mais a dificuldade do Teste de Conjuração ao deixar um alvo Enfeitiçado ou Amedrontado, você também pode escolher como o alvo agirá no turno seguinte: mover-se até metade da velocidade, atacar um alvo (inclusive a si mesmo) ou largar ou apanhar um item.',
		],
		[spell('charm', 'fear')],
	),
	perk(
		70,
		[
			'mithridatism',
			'Mitridatismo',
			'Mithridatism',
			'Você tem Vantagem nos Testes de Resistência contra ficar Enjoado e reduz o dano de veneno recebido em 2.',
		],
		[stat('might', 4), training('medicine')],
	),
	perk(
		70,
		[
			'mounted-combatant',
			'Combatente montado',
			'Mounted Combatant',
			'Você tem Vantagem nos testes para evitar cair de uma montaria. Montado, pode empunhar armas brancas de duas mãos ou Versáteis com uma mão e recebe os benefícios da empunhadura de duas mãos.',
		],
		[stat('might', 4), training('survival')],
	),
	perk(
		70,
		[
			'necromancer',
			'Necromante',
			'Necromancer',
			`Ao manter Concentração em ${titleCase(spellTitles.raise)}, escolha um Morto-vivo sob seu controle. Ele recupera PV iguais à metade do seu nível, arredondada para cima.`,
		],
		[spell('raise')],
	),
	perk(
		70,
		[
			'new-training',
			'Novo treinamento',
			'New Training',
			'Você ganha um treinamento de sua escolha. Você pode pegar essa habilidade mais de uma vez.',
		],
		[],
		'unlimited',
		'training',
	),
	perk(
		70,
		[
			'pack-mule',
			'Mula de carga',
			'Pack Mule',
			'Você ganha dois espaços para itens. Você pode pegar essa habilidade mais de uma vez.',
		],
		[stat('might', 4), training('brawl')],
		'unlimited',
	),
	perk(
		70,
		[
			'panache',
			'Estilo',
			'Panache',
			'Se acertar um ataque em um inimigo Imediato, o próximo Teste de Resistência que fizer contra um ataque antes do seu próximo turno tem Vantagem.',
		],
		[stat('dexterity', 4), training('brawl', 'finesse', 'melee')],
	),
	perk(
		70,
		[
			'peerless-athlete',
			'Atleta incomparável',
			'Peerless Athlete',
			'No início do seu turno, você pode se levantar da condição Caído sem gastar Ação. Você pode abrir mão do Movimento para Saltar.',
		],
		[stat('might', 4), training('brawl')],
	),
	perk(
		70,
		[
			'perfect-parry',
			'Aparo perfeito',
			'Perfect Parry',
			"Quando obtiver um crítico em um Teste de Resistência contra um ataque de Armas Brancas, você pode desviá-lo para outro alvo válido ou para o atacante. Role o dano novamente.",
		],
		[stat('dexterity', 7)],
	),
	perk(
		71,
		[
			'poisoner',
			'Envenenador',
			'Poisoner',
			'Ao atacar com sua arma equipada, você pode revesti-la com veneno.',
		],
		[stat('dexterity', 4), training('finesse')],
	),
	perk(
		71,
		[
			'protector',
			'Protetor',
			'Protector',
			"Com uma arma de Defesa equipada, se um aliado no alcance da arma falhar numa Resistência de Reflexo e você vir o efeito que a provocou, pode repetir o teste por ele usando Defesa.",
		],
		[stat('awareness', 4), training('melee', 'ranged')],
	),
	perk(
		71,
		[
			'provoker',
			'Provocador',
			'Provoker',
			"Use sua Ação ou abra mão do Movimento para provocar um inimigo que possa vê-lo ou ouvi-lo. Passe em um teste de Influência para deixá-lo Vulnerável ao atacar até o início do próximo turno do seu grupo ou até ele causar dano a você.",
		],
		[stat('presence', 4), training('influence')],
	),
	perk(
		71,
		[
			'quality-assurance',
			'Garantia de qualidade',
			'Quality Assurance',
			'Se gastar Mana em uma Conjuração e o alvo não for afetado, recupere metade da Mana gasta, arredondada para baixo.',
		],
		[spell()],
	),
	perk(
		71,
		[
			'quick-draw',
			'Saque rápido',
			'Quick Draw',
			'Quando começar um combate, você pode fazer um ataque à distância ou com uma arma Arremessável antes do primeiro turno. O ataque sofre Desvantagem se usar uma arma de duas mãos.',
		],
		[stat('awareness', 7), training('detect'), training('ranged')],
	),
	perk(
		71,
		[
			'rally',
			'Reagrupar',
			'Rally',
			'Uma vez por Jornada, use uma Ação para elevar a moral dos aliados. Cada um ganha 1 ponto de Sorte e perde uma condição entre Enfeitiçado ou Amedrontado que o esteja afetando.',
		],
		[stat('presence', 4), training('leadership')],
	),
	perk(
		71,
		[
			'reanimator',
			'Reanimador',
			'Reanimator',
			"Faça um ritual de 10 minutos com o cadáver de um Ser que não era Artificial nem Morto-Vivo e cujos DV eram iguais ou inferiores ao seu nível. Ele se ergue como em Despertar os mortos e permanece sob seu controle até você repetir o ritual. Ele usa seu Arcanismo, Ofício ou Misticismo para os testes.",
		],
		[training('craft'), training('arcana', 'mysticism')],
	),
	perk(
		71,
		[
			'resourceful',
			'Engenhoso',
			'Resourceful',
			'Gaste 1 ponto de Sorte para lembrar que colocou no seu inventário um item de até 50 pratas. O item sempre esteve lá. Faça isso gastando sua Ação ou abrindo mão do Movimento.',
		],
		[stat('luck', 4), training('craft')],
	),
	perk(
		71,
		[
			'ricochet',
			'Ricochete',
			'Ricochet',
			"Seus ataques com armas à distância e Arremessáveis podem visar alvos do outro lado de uma esquina, desde que você tenha visto ou ouvido o alvo na última rodada.",
		],
		[stat('awareness', 4), training('detect')],
	),
	perk(
		71,
		[
			'ritualist',
			'Ritualista',
			'Ritualist',
			"Gaste um Dado de Estudo para realizar um ritual como uma Ação.",
		],
		[training('arcana', 'mysticism')],
	),
	perk(
		72,
		[
			'sage',
			'Sábio',
			'Sage',
			'Gaste uma Ação ou abra mão do Movimento para dar um dos seus Dados de Estudo a um aliado que possa vê-lo ou ouvi-lo.',
		],
		[stat('reason', 4), training('leadership')],
	),
	perk(
		72,
		[
			'salbenist',
			'Ungidor',
			'Salbenist',
			"Faça um ritual com uma arma e um óleo. No seu turno, você pode revestir a arma sem gastar Ação nem consumir o óleo. O revestimento dura até você dispensá-lo, aplicar outro óleo ou repetir o ritual.",
		],
		[training('craft'), training('mysticism')],
	),
	perk(
		72,
		[
			'scout',
			'Batedor',
			'Scout',
			'Você pode coletar ou caçar enquanto passa uma Jornada viajando e não pode se perder durante a viagem. Você também ganha um Dado de Estudo ao passar uma Jornada viajando.',
		],
		[stat('awareness', 4), training('detect'), training('survival')],
	),
	perk(
		72,
		[
			'second-wind',
			'Segundo fôlego',
			'Second Wind',
			'Uma vez por Jornada, gaste uma Ação ou abra mão do Movimento para recuperar PV iguais a 1d6 mais sua Força.',
		],
		[stat('might', 4), training('brawl')],
	),
	perk(
		72,
		[
			'secret-of-mana',
			'Segredo da Mana',
			'Secret of Mana',
			'Sua Mana máxima aumenta em 2 e seu limite de Conjuração em 1. Você pode pegar essa habilidade mais de uma vez.',
		],
		[spell()],
		'unlimited',
	),
	perk(
		72,
		[
			'selfless',
			'Altruísta',
			'Selfless',
			'Uma vez por turno, quando um aliado Próximo sofrer dano, você pode sofrer o dano por ele. Esse dano não pode ser reduzido.',
		],
		[spell('bless')],
	),
	perk(
		72,
		[
			'sentinel',
			'Sentinela',
			'Sentinel',
			'Se você acertar com um ataque de Briga ou de Armas Brancas um inimigo ao seu alcance que poderia Agarrar, ele não pode se mover pelo resto do turno.',
		],
		[stat('might', 4), training('brawl', 'melee')],
	),
	perk(
		72,
		[
			'shapechanger',
			'Metamorfo',
			'Shapechanger',
			`Quando você é alvo da própria ${titleCase(spellTitles.polymorph)}, usa sua perícia de Conjuração para as Ações da forma assumida e não gasta Mana para manter a Concentração exigida por esse feitiço.`,
		],
		[spell('polymorph')],
	),
	perk(
		72,
		[
			'sharpshooter',
			'Atirador de elite',
			'Sharpshooter',
			'Abra mão do movimento para começar a manter Concentração nessa habilidade. A rolagem necessária para causar crítico nos seus ataques à distância diminui em 1 até você se mover.',
		],
		[stat('awareness', 7), training('ranged')],
	),
	perk(
		72,
		[
			'silver-tongued',
			'Língua de prata',
			'Silver Tongued',
			'A rolagem necessária para obter crítico nos testes sociais de Influência diminui em 1. Você pode pegar essa habilidade até quatro vezes. Uma vez por cena, se falhar em um teste social de Influência, você pode rerrolá-lo.',
		],
		[stat('presence', 7), training('influence')],
		4,
	),
	perk(
		72,
		[
			'situational-awareness',
			'Atenção situacional',
			'Situational Awareness',
			'Você tem Vantagem nos testes contra surpresa e ser Flanqueado não deixa você Vulnerável.',
		],
		[stat('awareness', 7), training('detect')],
	),
	perk(
		72,
		[
			'sixth-sense',
			'Sexto sentido',
			'Sixth Sense',
			'Você ignora a condição Cego para Testes de perícia e de Resistência que dependam da visão.',
		],
		[stat('awareness', 6), training('detect')],
	),
	perk(
		72,
		[
			'skirmisher',
			'Escaramuçador',
			'Skirmisher',
			'Sua penalidade de armadura nos Testes de Resistência de Reflexo diminui em 1 e sua velocidade aumenta em 5 pés. Você também pode atravessar espaços ocupados por seres. Você pode pegar essa habilidade até três vezes.',
		],
		[stat('dexterity', 4), training('finesse', 'melee')],
		3,
	),
	perk(
		72,
		[
			'snareroot-trapper',
			'Armadilheiro de raízes',
			'Snareroot Trapper',
			'Você pode manter uma Conjuração de Brotar com a Forma de Entrega Glifo ativa sem manter Concentração. Essa Conjuração não gasta Mana na Forma de Entrega.',
		],
		[spell('sprout')],
	),
	perk(
		72,
		[
			'steady-aim',
			'Mira firme',
			'Steady Aim',
			'No seu turno, seus ataques à distância causam +2 de dano contra alvos que não se moveram desde o seu último turno.',
		],
		[training('detect'), training('ranged')],
	),
	perk(
		73,
		[
			'storm-raiser',
			'Invocador de tempestades',
			'Storm Raiser',
			"Faça um ritual de 10 minutos para provocar ou encerrar tempestades a até 6 milhas. O efeito dura Cd4 Jornadas.",
		],
		[stat('awareness', 4), training('mysticism')],
	),
	perk(
		73,
		[
			'strategist',
			'Estrategista',
			'Strategist',
			"Seus ataques contra inimigos a alcance Imediato de um aliado têm Vantagem se esse aliado não estiver Incapacitado. Você pode usar sua Ação ou abrir mão do Movimento para fazer um teste de Liderança. Se passar, conceda essa Vantagem também a um aliado que possa vê-lo ou ouvi-lo nesta rodada.",
		],
		[stat('awareness', 4), training('leadership')],
	),
	perk(
		73,
		[
			'swimmer',
			'Nadador',
			'Swimmer',
			'Você ganha Natação e ignora terreno difícil causado por líquidos. Se já tem Natação, só começa a Sufocar depois de ficar uma cena inteira sem ar. Você pode pegar essa habilidade duas vezes.',
		],
		[stat('might', 4)],
		2,
	),
	perk(
		73,
		[
			'telepath',
			'Telepata',
			'Telepath',
			'Gaste uma Ação ou abra mão do Movimento para começar a manter Concentração nessa habilidade. Enquanto mantiver Concentração, você percebe por Telepatia seres capazes de pensar até a distância Distante.',
		],
		[stat('reason', 7)],
	),
	perk(
		73,
		[
			'tough',
			'Resistente',
			'Tough',
			'Seus PV máximos recebem bônus igual ao seu nível. Você pode pegar essa habilidade mais de uma vez.',
		],
		[stat('might', 7)],
		'unlimited',
	),
	perk(
		73,
		[
			'transvection',
			'Voo de objetos',
			'Transvection',
			`Quando Conjura ${titleCase(spellTitles.levitate)} em um item, ele ganha velocidade de voo de 30 pés. A Conjuração tem duração contínua e termina antes se você usar essa habilidade de novo.`,
		],
		[spell('levitate')],
	),
	perk(
		73,
		[
			'treads-lightly',
			'Passos leves',
			'Treads Lightly',
			'Sua velocidade aumenta em 5 pés. Terreno difícil não mágico não reduz sua velocidade, exceto água e superfícies verticais. Você não aciona armadilhas ao passar sobre elas. Você pode pegar essa habilidade mais de uma vez.',
		],
		[stat('dexterity', 4), training('sneak')],
		'unlimited',
	),
	perk(
		73,
		[
			'unfailing-guidance',
			'Orientação infalível',
			'Unfailing Guidance',
			`Seus aliados ignoram Desvantagem nos Testes de Resistência provocados pelo alvo do seu feitiço ${titleCase(spellTitles.guide)}.`,
		],
		[spell('guide')],
	),
	perk(
		73,
		[
			'ungarmax',
			'Ungarmax',
			'Ungarmax',
			`Aliados que você coloca em Fúria com ${titleCase(spellTitles.apoplex)} ganham bônus de +1 em cada dado de dano que causarem.`,
		],
		[spell('apoplex')],
	),
	perk(
		73,
		[
			'vehement-magic',
			'Magia veemente',
			'Vehement Magic',
			'As rolagens de dano de feitiços que você Conjura explodem ao tirar 1.',
		],
		[spell()],
	),
	perk(
		73,
		[
			'vigilance',
			'Vigilância',
			'Vigilance',
			'Você pode Descansar sem dormir. Para remover Fadiga, continua precisando do Descanso normal.',
		],
		[stat('might', 4), training('detect')],
	),
	perk(
		73,
		[
			'vituperation',
			'Vitupério',
			'Vicious Mockery',
			'Gaste sua Ação ou abra mão do Movimento para fazer um teste de Influência contra um inimigo com penalidade igual à Moral dele. Se passar, ele fica Vulnerável até o seu próximo turno ou até causar dano. Seres sem Moral não podem ser afetados.',
		],
		[stat('presence', 4), training('influence')],
	),
	perk(
		73,
		[
			'water-walker',
			'Passos sobre a água',
			'Water Walker',
			'Você pode caminhar sobre a água.',
		],
		[spell('aqua')],
	),
	perk(
		73,
		[
			'witchsight',
			'Vista sobrenatural',
			'Witchsight',
			'Gaste sua Ação ou abra mão do Movimento para começar a manter Concentração nessa habilidade. Enquanto mantiver Concentração, você tem Visão plena e não é enganado por ilusões nem invisibilidade.',
		],
		[stat('awareness', 4), training('arcana', 'mysticism')],
	),
	perk(68, ["corpse-exploder", "Explosão Cadavérica", "Corpse Exploder",
		"Conjure sobre um cadáver ou Morto-Vivo que você tenha criado. Gaste 2 Mana para fazê-lo explodir com seu Teste de Conjuração. A explosão causa 2d6! de dano a todos a alcance Próximo e os deixa Enjoados (Cd4 de dano). Você também pode gastar os 2 Mana para conceder ao alvo a Ação Explodir do Zumbi Explosivo (p. 181) no lugar da explosão imediata.",
		"You can Cast to Target a corpse or Undead you have created and spend 2 Mana to either: • Cause it to explode, using your Cast Check. This deals 2d6! damage to all within Near and they are Sickened (Cd4 damage). • Give it the Boom Action from the Boomer Zombie (p. 181)."], [spell('gas'), spell('raise')]),
	perk(68, ["covering-fire", "Fogo de Cobertura", "Covering Fire",
		"Uma vez por rodada, quando um inimigo visar um aliado, você pode gastar 1 ponto de Sorte para atacar esse inimigo imediatamente. Se acertar, ele fica Vulnerável pelo turno.",
		"Once per Round, as one of your Allies is Targeted by an Enemy, you can spend 1 Luck to immediately attack that Enemy. If you hit, that Enemy is Vulnerable for the Turn."], [stat('awareness', 4), training('melee', 'ranged')]),
	perk(72, ["shieldmaster", "Mestre do Escudo", "Shieldmaster",
		"Some os bônus do teste de Defesa também à rolagem de redução de dano.",
		"Add bonuses to your Defense Check to the damage reduction roll as well."], [stat('might', 7), training('melee')]),
	perk(68, ["counterspell", "Contramágica", "Counterspell",
		"Uma vez por rodada, quando outro Ser realiza uma Ação, você pode Conjurar Quebrar feitiço imediatamente.",
		"Once per Round, you can Cast Dispel immediately when another Being takes an Action."], [spell('dispel')]),
	perk(69, ["innervate", "Infusão de mana", "Innervate",
		"Use sua Ação ou abra mão do Movimento para transferir qualquer quantidade da sua Mana a um Ser Imediato.",
		"Use your Action or skip your Move to give any amount of your Mana to a Close Being."], [spell()]),
	perk(71, ["portalmancer", "Portalista", "Portalmancer",
		"Você pode colocar o segundo portal de Portal a alcance Distante. Nenhum dos portais precisa de uma superfície.",
		"You can place the second portal of Portal out to Far. Neither portal needs a surface."], [spell('portal')]),
	perk(71, ["reflective-barrier", "Barreira refletora", "Reflective Barrier",
		"Quando reduzir o dano sofrido por um alvo do seu Escudo Arcano, você pode causar ao atacante dano igual à redução.",
		"When your Ward reduces damage to a Target, you can deal the amount prevented to the attacker."], [spell('ward')]),
	perk(71, ["rune-scribe", "Escriba de runas", "Rune Scribe",
		"Faça um ritual com um item para gravar uma runa com um poder de relíquia de até 250 ouros. Repita o ritual para ativar a runa. Siga as regras de combinação de poderes. Você pode escolher este talento várias vezes e manter uma runa ativa por escolha.",
		"Perform a Ritual with an Item to inscribe a Rune with a Relic Power worth up to 250g. Repeat the Ritual to activate the Rune. Follow the Combining Powers rules. You can take this Perk multiple times and have one active Rune per selection."], [training('craft'), training('arcana', 'mysticism')], 'unlimited'),
	perk(73, ["vampiric-embrace", "Abraço vampírico", "Vampiric Embrace",
		"Você pode redirecionar a cura de Drenar vida para um aliado Próximo.",
		"You can redirect the healing from Leech to a Near Ally."], [spell('leech')]),
];
