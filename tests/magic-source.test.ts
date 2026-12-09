import { describe, expect, it } from 'vitest';
import {
	alchemyItems,
	alchemyItemUse,
	alchemyRules,
	alchemyUseRules,
	castingRules,
	deliveries,
	eligibleFormulas,
	formulaMaxPrice,
	spells,
	trinketSuggestions,
} from '@vagabond/rulebook/magic';
import type { DamageBase } from '@vagabond/rulebook/magic';
import {
	englishAlchemyItems,
	englishAlchemyItemUse,
	englishAlchemyRules,
	englishAlchemyUseRules,
} from '@vagabond/rulebook/magic-en';
import {
	englishCastingRules,
	englishDeliveries,
	englishSpells,
} from '@vagabond/rulebook/magic-en';
import { effectsOfSpell, spellsByEffect } from '@vagabond/rulebook/spell-effects';
import { deriveCharacter } from '@vagabond/domain/character';
import { serializeSheet } from '../apps/web/src/export/sheet';
import { buyer } from './fixtures/purchases';

// Independent inventory: spell index p. 92, compared against the headers on pp. 92–98.
const spellPages: Record<number, string> = {
	92: 'adhere amplify',
	93: 'animate apoplex aqua babble beast bless blink burn charm color',
	94: 'confuse cure morph disintegrate dispel doom enchant enflesh erupt',
	95: 'fade fear fog forge freeze frostburn gas goop guide gust hand',
	96: 'hold hymn junk kinesis knock leech levitate life light mend',
	97: 'mirage missile moon mute polymorph portal raise rust shade shrink',
	98: 'sleep speak sprout tempo terraform truth ward zap',
};

it('classifica todo feitiço do catálogo na referência sem incluir entradas desconhecidas', () => {
	expect(new Set(Object.values(spellsByEffect).flat())).toEqual(
		new Set(spells.map(({ id }) => id)),
	);
	expect(effectsOfSpell('tempo')).toEqual(['buff', 'debuff']);
});

const spellDamage = new Map<string, DamageBase>([
	['adhere', 'Ácido'],
	['enflesh', 'Ácido'],
	['goop', 'Ácido'],
	['rust', 'Ácido'],
	['disintegrate', 'Choque'],
	['zap', 'Choque'],
	['kinesis', 'Contusão'],
	['hand', 'Contusão'],
	['missile', 'Magia'],
	['sprout', 'Contusão'],
	['terraform', 'Contusão'],
	['burn', 'Fogo'],
	['erupt', 'Fogo'],
	['light', 'Fogo'],
	['fog', 'Frio'],
	['freeze', 'Frio'],
	['frostburn', 'Frio'],
	['moon', 'Frio'],
	['gas', 'Veneno'],
	['leech', 'Veneno'],
]);

const spellCritical = 'adhere amplify apoplex babble burn charm color confuse morph dispel doom enflesh erupt fear frostburn gas goop guide light mute shrink sleep tempo zap'.split(' ');
const spellUpcast = 'adhere animate aqua beast cure disintegrate enchant forge gust hand hold hymn junk kinesis levitate life mend polymorph raise sleep tempo'.split(' ');
const objectCreation = ['forge', 'freeze', 'mirage'];
const spellRows = Object.entries(spellPages).flatMap(([page, ids]) =>
	ids.split(' ').map((id) => ({ id, page: Number(page) })),
);

// Independent transcription in the order of the three printed columns of p. 84,
// with the headings used to disambiguate variants of the same name.
const alchemyRows = [
	['acid-basic', 5000],
	['acid-defoliator', 5000],
	['acid-green-slime', 50_000],
	['acid-oxidizing', 5000],
	['adhesive', 5000],
	['alchemists-fire', 5000],
	['alkahest', 5000],
	['antitoxin', 5000],
	['candle-basic', 1],
	['candle-calming', 25_000],
	['candle-insectbane', 100],
	['candle-restful', 25_000],
	['clearbreath', 5000],
	['darksight-powder', 5000],
	['dwarfblind-stone', 20_000],
	['frigid-azote', 5000],
	['gravebane', 20_000],
	['holy-water', 5000],
	['homunculus-soup', 75_000],
	['ice-skin', 5000],
	['insect-repellent', 5000],
	['instant-rope', 20_000],
	['instant-wall', 50_000],
	['levin-shell', 5000],
	['longbreath', 5000],
	['oil-basic', 1000],
	['oil-anointing', 5000],
	['oil-bladefire', 5000],
	['oil-bloodletter', 50_000],
	['oil-crones-ire', 50_000],
	['oil-ghostflame', 50_000],
	['oil-wyrmwound', 50_000],
	['perfume', 5000],
	['poison-basic', 2000],
	['poison-deadly-nightshade', 20_000],
	['poison-truth-serum', 20_000],
	['potion-anger-i', 25_000],
	['potion-anger-ii', 250_000],
	['potion-anger-iii', 2_500_000],
	['potion-clairaudience', 500_000],
	['potion-clairvoyance', 1_250_000],
	['potion-control-beast', 250_000],
	['potion-control-person', 2_500_000],
	['potion-control-monster', 12_500_000],
	['potion-esp', 2_500_000],
	['potion-diminution', 250_000],
	['potion-flying', 12_500_000],
	['potion-freedom', 2_500_000],
	['potion-gaseous-form', 2_500_000],
	['potion-giant-strength', 2_500_000],
	['potion-growth', 1_750_000],
	['potion-healing-i', 25_000],
	['potion-healing-ii', 250_000],
	['potion-healing-iii', 2_500_000],
	['potion-invisibility', 500_000],
	['potion-invulnerability-i', 200_000],
	['potion-invulnerability-ii', 5_000_000],
	['potion-invulnerability-iii', 125_000_000],
	['potion-levitation', 400_000],
	['potion-mana-i', 75_000],
	['potion-mana-ii', 150_000],
	['potion-mana-iii', 500_000],
	['potion-polymorph', 700_000],
	['potion-regeneration-i', 50_000],
	['potion-regeneration-ii', 100_000],
	['potion-regeneration-iii', 1_000_000],
	['potion-cold-resistance', 250_000],
	['potion-fire-resistance', 250_000],
	['potion-shock-resistance', 250_000],
	['potion-speed-i', 25_000],
	['potion-speed-ii', 75_000],
	['potion-speed-iii', 250_000],
	['shriek-paste', 5000],
	['smelling-salts', 500],
	['smoke-stick', 1000],
	['soap', 2],
	['splash-catalyst', 25_000],
	['sunrod', 5000],
	['tanglefoot-bag', 5000],
	['thunderstone', 5000],
	['toothpaste', 500],
	['torch-basic', 100],
	['torch-frigidflame', 20_000],
	['torch-repel-beast', 20_000],
	['torch-sentry', 50_000],
	['tindertwig', 5000],
] as const;

// Clause witnesses from the individual descriptions (pp. 83–89), indexed by item.
// The price inventory above is independent of these description rows. Inherited clauses are
// checked separately so every oil, candle, and torch variant retains the parent rule.
const alchemyClauses = [
	[
		'acid-basic',
		83,
		'Ácido',
		'atingido|d6 de dano|Em Chamas (Cd4)',
		'hit|d6 damage|Burning (Cd4)',
	],
	[
		'acid-defoliator',
		83,
		'Ácido',
		'atingido|d6 de dano|madeira ou plantas|Em Chamas (Cd6)|Alvo for um ponto|plantas naturais|distância Imediata|morrem de imediato',
		'hit|d6 damage|wood or plants|Burning (Cd6)|Target is a point|natural plants|Close to it|immediately die',
	],
	[
		'acid-green-slime',
		83,
		'Ácido',
		'Contém um lodo verde|Primordial (Lodo) Médio|2 DV (9 PV)|0 pés (Aderência)|linha de frente|Moral 12|1 encontrado|enxerga mesmo sob a condição Cego|Armadura 0|Imune a ácido e veneno|Fraco a frio e fogo|Cego, Fadiga, Caído e Enjoado|espaço ocupado|1 polegada sem se espremer|Consumir (Fortitude)|Seres em seu espaço|Em Chamas (2d8)|Se morrerem assim|viram outro lodo verde|luz solar|efeitos que encerram Enjoado|efeitos que matam bactérias',
		'Contains a green slime|Medium Primordial (Slime)|2 HD (9 HP)|0 feet (Cling)|Frontline|Morale 12|1 appearing|Blindsight|Armor 0|Immune to Acid and Poison|Weak to Cold and Fire|Blinded, Fatigue, Prone, and Sickened|occupied spaces|1 inch without squeezing|Consume (Endure)|Beings in its space|Burning (2d8)|If they die this way|become green slimes|Sunlight|ends Sickened|kills bacteria',
	],
	[
		'acid-oxidizing',
		83,
		'Ácido',
		'atingido|d6 de dano|for de metal|Em Chamas (Cd6)',
		'hit|d6 damage|made of metal|Burning (Cd6)',
	],
	[
		'adhesive',
		83,
		'Preparado',
		'Objeto de até 10 libras|sem estar equipado ou preso a uma Estrutura|prende esse Objeto|pelo menos 10 libras',
		'Object weighing 10 pounds or less|neither Equipped nor fastened to a Structure|bonds the Object|at least 10 pounds',
	],
	[
		'alchemists-fire',
		83,
		'Explosivo',
		'acende ao entrar em contato com oxigênio|Alvo atingido|d6 de dano|Em Chamas (Cd4)',
		'ignites when exposed to oxygen|hit Target|d6 damage|Burning (Cd4)',
	],
	[
		'alkahest',
		83,
		'Preparado',
		'sobre ou dentro de um Item alquímico|Em 1 minuto|materiais brutos',
		'on or within an Alchemical Item|after 1 Minute|raw materials',
	],
	[
		'antitoxin',
		83,
		'Preparado',
		'consumo|encerra a condição Enjoado',
		'consumer|Removes the Sickened Status',
	],
	[
		'candle-basic',
		83,
		'Tocha',
		'Luz a distância Imediata|1 hora',
		'light out to Close|1 Hour',
	],
	[
		'candle-calming',
		83,
		'Tocha',
		'aroma fresco|Seres na Luz|Vantagem em testes de resistência|Em Fúria ou Amedrontado',
		'fresh, crisp odor|Those in its Light|Favor on Saves|Berserk or Frightened',
	],
	[
		'candle-insectbane',
		84,
		'Tocha',
		'Insetos|como se estivessem Amedrontados|enquanto estiverem na Luz',
		'Insects|act as Frightened|while within the light',
	],
	[
		'candle-restful',
		84,
		'Tocha',
		'aroma acolhedor|distância Próxima|Uma vez por Jornada|fizer uma Pausa nessa área|Vantagem|próximo teste de resistência de Vontade nessa Jornada',
		'cozy odor|within Near|Once per Shift|takes a Breather in this area|Favor|next Will Save that Shift',
	],
	[
		'clearbreath',
		84,
		'Poção',
		'inalar|Vantagem em testes de resistência|odores nocivos e gases|1 hora',
		'inhales|Favor on Saves|foul smells and gases|1 Hour',
	],
	[
		'darksight-powder',
		84,
		'Preparado',
		'Brilha|Visão no Escuro|distância Imediata|invisível à visão normal|além dessa distância|cerca de 10 palavras',
		'glows|Darksight|beyond Close|normal vision|beyond Close|roughly 10 words',
	],
	[
		'dwarfblind-stone',
		85,
		'Explosivo',
		'Alvo atingido|Visão no Escuro|Cego (Cd6)',
		'hit Target|Darksight|Blinded (Cd6)',
	],
	[
		'frigid-azote',
		85,
		'Explosivo',
		'Alvo atingido|d6 de dano|Velocidade cai à metade|fim do próximo Turno dele',
		'hit with this Item|d6 damage|Speed is halved|end of its next Turn',
	],
	[
		'gravebane',
		85,
		'Preparado',
		'fumaça até distância Próxima|1 minuto|vento forte|Mortos-Vivos na fumaça|Atordoados|ignorando imunidades',
		'smoke fills the area out to Near|1 Minute|strong wind|Undead|Dazed while in the smoke|ignoring Immunities',
	],
	[
		'holy-water',
		85,
		'Preparado',
		'Mortos-Vivos e Seres Infernais atingidos|d6 de dano|Em Chamas (Cd4)',
		'Undead and Hellspawn hit|d6 damage|Burning (Cd4)',
	],
	[
		'homunculus-soup',
		85,
		'Preparado',
		'sob o controle do alquimista|Ofício do alquimista em todos os testes|sangue do mesmo alquimista|mais antigo morre|Artificial Pequeno|1 DV (1 PV)|10 pés e Voo 40 pés|linha intermediária|Moral 3|1 encontrado|Visão no Escuro e Ecolocalização|Armadura 0|Imune a veneno, Enfeitiçado e Enjoado|Mordida (ataque corpo a corpo)|1 (d3)|uma vez por dia|exige Fortitude|Enjoado (Cd6 Rodadas, Inconsciente até sofrer dano)|Cuspir Ácido (ataque à distância, Próxima)|2 (d4) e Em Chamas (Cd4)',
		'under the Alchemist’s control|Craft Skill for any Checks|same Alchemist’s blood|oldest dies|Small Artificial|1 HD (1 HP)|10-foot Speed and 40-foot Fly|Midline|Morale 3|1 appearing|Darksight and Echolocation|Armor 0|immune to Poison, Charmed, and Sickened|Bite (Melee)|1 (d3)|1/Day|pass Endure|Sickened (Cd6 Rounds, Unconscious until it takes damage)|Spit Acid (Ranged, Near)|2 (d4) and Burning (Cd4)',
	],
	[
		'ice-skin',
		85,
		'Preparado',
		'Uma dose|Ser Médio ou menor|1 Jornada|protege-o de Frio Intenso',
		'One dose|Medium or smaller Being|for a Shift|protected against Bitter Cold',
	],
	[
		'insect-repellent',
		85,
		'Preparado',
		'Ser Médio ou menor|1 Jornada|insetos até distância Próxima|como se estivessem Amedrontados',
		'Medium or Smaller Being|for a Shift|insects Near it|act as Frightened',
	],
	[
		'instant-rope',
		85,
		'Preparado',
		'Ao derramar|corda de 50 pés|1 minuto|se desfaz em pó',
		"When poured|50' rope|1 Minute|crumbling to dust",
	],
	[
		'instant-wall',
		85,
		'Preparado',
		'10 pés de comprimento e altura|1 pé de espessura|orientação que escolher|20 PV|Armadura 2|vira pó após 1 minuto ou ao ser destruída',
		"10' in length and height|1' in width|orientation of the user's choice|20 HP|Armor: 2|crumbles to dust after 1 Minute or if it is destroyed",
	],
	[
		'levin-shell',
		85,
		'Explosivo',
		'faíscas ao contato com oxigênio|Alvo atingido|d6 de dano|demais Seres a distância Imediata sofrem metade|Ser que sofrer esse dano|Atordoado|fim do próprio próximo Turno',
		'sparks when exposed to oxygen|Target hit|d6 damage|any other Close Beings take half|Being that takes this damage|Dazed|end of its next Turn',
	],
	[
		'longbreath',
		85,
		'Poção',
		'1 hora após inalar|prender a respiração indefinidamente|enquanto não estiver Incapacitado',
		"1 Hour after inhaling|hold its breath indefinitely|while it's not Incapacitated",
	],
	[
		'oil-basic',
		85,
		'Óleo',
		'5 pés de lado|Alvo Médio ou menor|até 1 semana|lavado',
		"5' square area|Medium or smaller Target|1 week|washed off",
	],
	[
		'oil-anointing',
		85,
		'Óleo',
		'acenda o óleo|conta como Prateada|Seres Infernais, Licantropos e Mortos-Vivos|ignora Armadura e Imunidade|um dado de dano a mais',
		'then ignited|counts as Silvered|Hellspawn, Lycanthropes, and Undead|ignores Armor and Immunity|an extra damage die',
	],
	[
		'oil-bladefire',
		85,
		'Óleo',
		'acenda o óleo|emite Luz até distância Próxima|ataques deixam o Alvo Em Chamas (Cd4)',
		'then ignited|sheds Light out to Near|attacks with it cause the Target to be Burning (Cd4)',
	],
	[
		'oil-bloodletter',
		86,
		'Óleo',
		'acenda o óleo|acertar um Ser com metade dos PV ou menos|explodir com 1|sangra profusamente por uma Jornada|Vantagem em testes de Sobrevivência para rastreá-lo',
		'then ignited|attacks that hit Beings with half their HP or less|Explode on a 1|bleed profusely for the Shift|Favor on Survival Checks to track it',
	],
	[
		'oil-crones-ire',
		86,
		'Óleo',
		'acenda o óleo|explodir com 1|Alvo capaz de conjurar|mantendo a Concentração|algum dado explodir|perde a Concentração',
		'then ignited|Explode on a 1|Target can Cast|Target is Focusing|any of the dice do Explode|its Focus ends',
	],
	[
		'oil-ghostflame',
		86,
		'Óleo',
		'acenda o óleo|ataques podem acertar|Seres incorpóreos',
		'then ignited|attacks can hit|incorporeal Beings',
	],
	[
		'oil-wyrmwound',
		86,
		'Óleo',
		'acenda o óleo|Seres com escamas|dados de dano podem explodir|ignora 2 de Armadura',
		'then ignited|scaled Beings|damage against scaled Beings can Explode|ignores 2 Armor',
	],
	['perfume', 86, 'Preparado', 'spray|aroma agradável', 'fragrant|spray'],
	[
		'poison-basic',
		86,
		'Veneno',
		'ingerir ou for ferido|Arma coberta com ele|Enjoado (dano de Cd4)',
		'who consume it|injured with Weapons coated with it|Sickened (Cd4 damage)',
	],
	[
		'poison-deadly-nightshade',
		86,
		'Veneno',
		'ingerir ou for ferido|Arma coberta com ele|Enjoado (dano de Cd4)|maldição da Licantropia, remova-a',
		'who consume it|injured with Weapons coated with it|Sickened (Cd4 damage)|cursed with Lycanthropy, the curse is removed',
	],
	[
		'poison-truth-serum',
		86,
		'Veneno',
		'ingerir|Enjoado (Cd8, incapaz de mentir de propósito)',
		"who consume it|Sickened (Cd8, can't willingly lie)",
	],
	[
		'potion-anger-i',
		86,
		'Poção',
		'Quem a beber|Em Fúria|Rodadas igual à rolagem|Cd4',
		'consumer|Berserk|Rounds equal to the roll|Cd4',
	],
	[
		'potion-anger-ii',
		86,
		'Poção',
		'Quem a beber|Em Fúria|Rodadas igual à rolagem|Cd6',
		'consumer|Berserk|Rounds equal to the roll|Cd6',
	],
	[
		'potion-anger-iii',
		86,
		'Poção',
		'Quem a beber|Em Fúria|Rodadas igual à rolagem|Cd8',
		'consumer|Berserk|Rounds equal to the roll|Cd8',
	],
	[
		'potion-clairaudience',
		86,
		'Poção',
		'1 hora|ouça o que Seres à sua escolha|distância Distante ouvem|Pedra densa e metal obstruem',
		'1 Hour|hear what other Beings of their choice|within Far hear|obstructed by dense stone and metal',
	],
	[
		'potion-clairvoyance',
		86,
		'Poção',
		'1 hora|veja o que outro Ser à sua escolha|distância Distante vê|Pedra densa e metal obstruem',
		'1 Hour|see what another Being of their choice|within Far can see|obstructed by dense stone and metal',
	],
	['potion-control-beast', 86, 'Poção', 'Tipo: Fera', 'Eligible type: Beast'],
	[
		'potion-control-person',
		86,
		'Poção',
		'Anões, Elfos, Humanos e Goblins',
		'Dwarves, Elves, Humans, Goblins',
	],
	[
		'potion-control-monster',
		86,
		'Poção',
		'Dragões, Plantas, Gigantes e Mortos-Vivos',
		'Dragon, Plant, Giant, Undead',
	],
	[
		'potion-esp',
		87,
		'Poção',
		'1 hora|Telepatia até distância Distante|enxergar qualquer Ser capaz de pensar|exige Concentração|obstruído por pedra densa e metal|se você a abandonar|pelo menos 5 de dano de uma vez|manter Concentração em outro efeito',
		'1 Hour|Telepathy (Far)|see any Being capable of thought|requires Focus|obstructed by dense stone and metal|if you drop it|at least 5 damage from one instance|Focus on another effect',
	],
	[
		'potion-diminution',
		87,
		'Poção',
		'1 hora|se torna Pequeno|dados de dano diminuem uma categoria|mínimo d4',
		'1 Hour|becomes Small|damage dice are reduced by one size|minimum d4',
	],
	[
		'potion-flying',
		87,
		'Poção',
		'1 hora|Velocidade de Voo de 120 pés',
		"1 Hour|120' Fly Speed",
	],
	[
		'potion-freedom',
		87,
		'Poção',
		'1 hora|Imunidade a Contido e Paralisado',
		'1 Hour|Immune to the Restrained and Paralyzed Statuses',
	],
	[
		'potion-gaseous-form',
		87,
		'Poção',
		'1 hora|nuvem de gás|derruba de imediato tudo o que tem equipado|impossibilitado de equipar|infiltrando-se em espaços minúsculos|impossibilitado de atacar ou conjurar|imune a todo dano de ataques que não sejam feitos com Relíquias',
		"1 Hour|cloud of gas|immediately drop anything they have equipped|can't equip anything|seeping into tiny spaces|can't Attack or Cast|Immune to all damage from attacks that aren't made by Relics",
	],
	[
		'potion-giant-strength',
		87,
		'Poção',
		'1 hora|um dado de dano adicional|rochedos como armas brancas com a propriedade Arremessável (3d6 de dano)|até uma dessas poções por vez',
		'1 Hour|extra die of damage|boulders as Melee Weapons|Thrown Property (3d6 damage)|no more than one of these potions at a time',
	],
	[
		'potion-growth',
		87,
		'Poção',
		'1 hora|Tamanho aumenta uma categoria|um dado de dano adicional|até uma dessas poções por vez',
		'1 Hour|size increases by one|extra die of damage|no more than one of these potions at a time',
	],
	[
		'potion-healing-i',
		87,
		'Poção',
		'Recupere d6 + 1 PV ao beber',
		'consumer regains d6 + 1 HP',
	],
	[
		'potion-healing-ii',
		87,
		'Poção',
		'Recupere 2d6 + 2 PV ao beber',
		'consumer regains 2d6 + 2 HP',
	],
	[
		'potion-healing-iii',
		87,
		'Poção',
		'Recupere 3d6 + 3 PV ao beber',
		'consumer regains 3d6 + 3 HP',
	],
	[
		'potion-invisibility',
		87,
		'Poção',
		'tudo o que estiver vestindo ou carregando|Invisíveis por 1 hora|tentar ferir outro Ser',
		'everything they are wearing and carrying|Invisible|1 Hour|attempt to harm another Being',
	],
	[
		'potion-invulnerability-i',
		87,
		'Poção',
		'1 minuto|+1 de Armadura e em testes de resistência|outra Poção de Invulnerabilidade por 1 dia',
		'1 Minute|+1 to Armor and Saves|another Invulnerability Potion for 1 Day',
	],
	[
		'potion-invulnerability-ii',
		87,
		'Poção',
		'1 minuto|+2 de Armadura e em testes de resistência|outra Poção de Invulnerabilidade por 1 dia',
		'1 Minute|+2 to Armor and Saves|another Invulnerability Potion for 1 Day',
	],
	[
		'potion-invulnerability-iii',
		87,
		'Poção',
		'1 minuto|+3 de Armadura e em testes de resistência|outra Poção de Invulnerabilidade por 1 dia',
		'1 Minute|+3 to Armor and Saves|another Invulnerability Potion for 1 Day',
	],
	[
		'potion-levitation',
		87,
		'Poção',
		'1 hora|verticalmente no ar como em Voo|ganhar impulso para mover-se na horizontal',
		'1 Hour|vertically up and down in the air as if by Fly|gain momentum to Move horizontally',
	],
	[
		'potion-mana-i',
		87,
		'Poção',
		'd6 + 1 Mana ao beber|recupere Mana com um Descanso antes',
		'd6 + 1 Mana|must regain Mana from a Rest before',
	],
	[
		'potion-mana-ii',
		87,
		'Poção',
		'2d6 + 2 Mana ao beber|recupere Mana com um Descanso antes',
		'2d6 + 2 Mana|must regain Mana from a Rest before',
	],
	[
		'potion-mana-iii',
		87,
		'Poção',
		'3d6 + 3 Mana ao beber|recupere Mana com um Descanso antes',
		'3d6 + 3 Mana|must regain Mana from a Rest before',
	],
	[
		'potion-polymorph',
		88,
		'Poção',
		'1 hora|conforme Metamorfose|Velocidade, passivos, sentidos, Armadura, imunidades, fraquezas, Ações e habilidades da Fera|Mantenha seus PV e, quando possível, suas Ações e habilidades|não souber que está bebendo a poção ou se não escolher uma forma|d66',
		'1 Hour|as with Polymorph|Speed, Passives, Senses, Armor, immunities, weaknesses, Actions, and Abilities|Keep the consumer’s HP and, if possible, their Actions and Abilities|do not know they are drinking the potion or do not choose a form|d66',
	],
	[
		'potion-regeneration-i',
		88,
		'Poção',
		'consumir a poção|PV em quantidade igual à rolagem|Cd4',
		'consumer|HP equal to the roll|Cd4',
	],
	[
		'potion-regeneration-ii',
		88,
		'Poção',
		'consumir a poção|PV em quantidade igual à rolagem|Cd6',
		'consumer|HP equal to the roll|Cd6',
	],
	[
		'potion-regeneration-iii',
		88,
		'Poção',
		'consumir a poção|PV em quantidade igual à rolagem|Cd8',
		'consumer|HP equal to the roll|Cd8',
	],
	[
		'potion-cold-resistance',
		88,
		'Poção',
		'1 hora|protegido contra o Frio Extremo|testes de resistência contra ataques e magia de frio recebem +2|reduz dano de frio recebido em 1 por dado',
		"1 Hour|aren't harmed by Blistering Cold|+2 bonus to Saves against Cold-based attacks and magic|reduce any Cold damage they take by 1 per die",
	],
	[
		'potion-fire-resistance',
		88,
		'Poção',
		'1 hora|protegido contra o Calor Sufocante|testes de resistência contra ataques e magia de fogo recebem +2|reduz dano de fogo recebido em 1 por dado',
		"1 Hour|aren't harmed by Sweltering Heat|+2 bonus to Saves against Fire-based attacks and magic|reduce any Fire damage they take by 1 per die",
	],
	[
		'potion-shock-resistance',
		88,
		'Poção',
		'1 hora|testes de resistência contra Atordoado, Paralisado, ataques e magia de choque recebem +2|Reduza dano de choque recebido em 1 por dado',
		'1 Hour|+2 bonus to Saves against being Dazed, Paralyzed, and Shock-based attacks and magic|reduce any Shock damage they take by 1 per die',
	],
	[
		'potion-speed-i',
		88,
		'Poção',
		'1 hora|Velocidade aumenta em 5 pés',
		'1 Hour|Speed increases by 5 feet',
	],
	[
		'potion-speed-ii',
		88,
		'Poção',
		'1 hora|Velocidade aumenta em 10 pés',
		'1 Hour|Speed increases by 10 feet',
	],
	[
		'potion-speed-iii',
		88,
		'Poção',
		'1 hora|Velocidade aumenta em 15 pés',
		'1 Hour|Speed increases by 15 feet',
	],
	[
		'shriek-paste',
		88,
		'Preparado',
		'5 pés de lado|Ser Médio ou menor|até 1 semana|receber Luz até distância Próxima|cristaliza rapidamente|audível até 300 pés por 1 minuto|Se a luz sair do alcance|fim do Turno|pasta fica inerte',
		"5' square area|Medium or smaller Being|1 week|light is shed Near|rapidly crystallizes|audible within 300' for 1 Minute|light moves out of range|end of the Turn|paste is inert",
	],
	[
		'smelling-salts',
		88,
		'Preparado',
		'sob o nariz de um Ser|Inconsciente por sono|acorda de imediato',
		"under a Being's nose|Unconscious from sleep|immediately wakes up",
	],
	[
		'smoke-stick',
		88,
		'Preparado',
		'Cd6|fumaça opaca de 10 pés de largura|visível a até 1 milha ao ar livre|arremessado em ambiente fechado|esfera de até 60 pés',
		"Cd6|10' wide column of thick smoke|visible out to one mile outdoors|thrown indoors|up to a 60' sphere",
	],
	[
		'soap',
		88,
		'Preparado',
		'Barra perfumada de gordura e óleo para banho',
		'Fragrant bar of fat and oil, used for bathing',
	],
	[
		'splash-catalyst',
		89,
		'Explosivo',
		'outro Item alquímico usado em ataques|um único Ser|um ponto no mesmo alcance|Se passar no teste|todos os Seres a distância Imediata do ponto|como se tivessem sido atingidos',
		'another alchemical item used to make attacks|a single Being|a point within the same range|If you Pass|all Beings Close to the point|as if they had been hit',
	],
	[
		'sunrod',
		89,
		'Tocha',
		'golpear a haste|Luz até distância Próxima por uma Jornada|distância Imediata conta como luz solar',
		'when struck|Light out to Near for a Shift|within Close is Sunlight',
	],
	[
		'tanglefoot-bag',
		89,
		'Explosivo',
		'estoura com o impacto|Alvo atingido|Contido (Cd4 Rodadas)|Sem efeito debaixo d’água',
		'bursts on impact|Target who is hit|Restrained (Cd4 Rounds)|no effect underwater',
	],
	[
		'thunderstone',
		89,
		'Explosivo',
		'contra um Ser ou um ponto|estrondo ensurdecedor|distância Próxima do Alvo não consegue ouvir|fim do próprio próximo Turno',
		"ear-shattering bang|thrown at a Being or a point|Near the Target can't hear|end of its next Turn",
	],
	[
		'toothpaste',
		84,
		null,
		'5 pratas por unidade|regras gerais dos Itens alquímicos',
		'5 silver per unit|General Alchemical Item rules apply',
	],
	[
		'torch-basic',
		83,
		'Tocha',
		'Luz a distância Próxima por 1 hora',
		'light out to Near for 1 Hour',
	],
	[
		'torch-frigidflame',
		89,
		'Tocha',
		'Enquanto queimar|luz lunar|fonte de gelo em lugar de fogo',
		'While burning|Moonlight|source of ice rather than fire',
	],
	[
		'torch-repel-beast',
		89,
		'Tocha',
		'Enquanto queimar|Feras na Luz|Amedrontadas até sofrerem dano|não pode ficar Amedrontada desse modo por 1 dia',
		"While burning|Beasts in the Light|Frightened until they take damage|can't be Frightened this way for 1 Day",
	],
	[
		'torch-sentry',
		89,
		'Tocha',
		'Enquanto queimar|efeitos que causam Invisibilidade|suspensos dentro de sua Luz',
		'While burning|effects that cause Invisibility|suspended while in its Light',
	],
	[
		'tindertwig',
		89,
		'Tocha',
		'riscado em uma superfície áspera|Luz até distância Próxima|Não se consome com o tempo|reutilizado com a frequência e por quanto tempo desejar',
		'struck against a rough surface|casts light out to Near|do not burn out over time|reused as often and for as long as the user desires',
	],
] as const;

const bySpell = new Map(spells.map((entry) => [entry.id, entry]));
const byAlchemy = new Map(alchemyItems.map((entry) => [entry.id, entry]));
const hasPlaceholder = /\bTODO\b|\bTBD\b|[Pp]laceholder|[Ll]orem ipsum/;

it.each(alchemyRows)('compra %s somente com saldo suficiente', (id, price) => {
	const state = { ...buyer, purchases: [{ id, quantity: 1 }] };
	const result = deriveCharacter(state);
	expect(result.gear.balance).toBe(30000 - price);
	if (price > 30000)
		expect(() => serializeSheet(state)).toThrow('pendências');
	else {
		expect(result.issues).toEqual([]);
		expect(
			JSON.parse(serializeSheet(state)).inventario.itens,
		).toContainEqual(
			expect.objectContaining({
				id,
				pagoCobre: price,
				uso: expect.any(String),
			}),
		);
	}
});

describe('inventário independente de feitiços da Alpha 5', () => {
	it('coincide com os 60 feitiços do índice e das descrições', () => {
		expect(spells.filter(({ homebrew }) => !homebrew).map(({ id }) => id).sort()).toEqual(
			spellRows.map(({ id }) => id).sort(),
		);
		expect(
			spells
				.filter(({ critical, homebrew }) => critical && !homebrew)
				.map(({ id }) => id)
				.sort(),
		).toEqual([...spellCritical].sort());
		expect(
			spells
				.filter(({ upcast, homebrew }) => upcast && !homebrew)
				.map(({ id }) => id)
				.sort(),
		).toEqual([...spellUpcast].sort());
		expect(
			spells
				.filter(({ createsObject }) => createsObject)
				.map(({ id }) => id)
				.sort(),
		).toEqual(objectCreation);
	});

	it.each(spellRows)(
		'registra $id na página $page com efeito e base de dano',
		({ id, page }) => {
			const entry = bySpell.get(id);
			expect(entry).toMatchObject({
				page,
				damageBase: spellDamage.get(id) ?? null,
			});
			const printedDamage = spellDamage.get(id);
			const englishDamage = {
				Ácido: 'Acid',
				Choque: 'Shock',
				Contusão: 'Blunt',
				Fogo: 'Fire',
				Frio: 'Cold',
				Magia: 'Magic',
				Veneno: 'Poison',
			};
			expect(englishSpells[id].damageBase).toBe(
				printedDamage ? englishDamage[printedDamage] : null,
			);
			expect(entry?.description.trim().length).toBeGreaterThan(15);
			expect(entry?.duration).toBeTruthy();
			expect(entry?.description).not.toMatch(hasPlaceholder);
			expect(entry?.description).not.toMatch(
				/Damage Base|Caster|Target|Spell|Round|upcast/i,
			);
		},
	);

  it.each([
    ['adhere', 'gastar uma ação para usar o Movimento', 'unless they take an Action'],
    ['animate', 'se torna um Artificial', 'uses the Object Armor'],
    ['aqua', 'Item solto de até 2 Espaços', 'unsecured Item of 2 or fewer Slots'],
    ['babble', 'o que os outros entendem', 'what others comprehend'],
    ['beast', 'soma de DV das Feras pode chegar ao seu nível', 'no higher than your Level'],
    ['cure', 'imunes a ambas', 'Immune to them'],
    ['morph', 'caibam inteiramente', 'fit entirely'],
    ['dispel', 'alvos involuntários', 'unwilling Targets'],
    ['doom', 'impedidos de recuperar PV', "can't regain HP"],
    ['erupt', 'Em Chamas (d6)', 'Burning (d6'],
    ['fade', 'Cd4 rodadas', 'Cd4 Rounds'],
    ['fear', 'ao fim do próprio turno', 'end of its Turn'],
    ['forge', '2 Espaços e 2 ouros', '2 Slots or less and worth up to 2g'],
    ['freeze', '4 PV, 1 Armadura', '4 HP; 1 Armor'],
    ['gas', 'Quem respirar', 'those breathing'],
    ['goop', 'Em Chamas (d6)', 'Burning (d6'],
    ['gust', 'alvos Pequenos', 'Small Targets'],
    ['hand', 'montaria', 'Mount'],
    ['hold', 'primeira tentativa', 'first time'],
    ['hymn', 'Em Fúria e Amedrontado', 'Berserk and Frightened'],
    ['junk', 'Desmonte um Item', 'Scraps a'],
    ['kinesis', 'a alcance Próximo dele', 'within Near of the Target'],
    ['knock', 'ação Usar', 'Use Action'],
    ['leech', 'metade dos PV que ele perdeu', 'half the HP the Target loses'],
    ['levitate', 'Objetos Grandes ou maiores', 'Large and larger Objects'],
    ['life', '5 de Fadiga', '5 Fatigue'],
    ['mend', 'que não seja Relíquia', 'non-Relic Objects'],
    ['mirage', 'estacionário', 'stationary'],
    ['missile', 'dispensa teste de conjuração', 'does not require a Cast Check'],
    ['mute', 'dentro da Forma de Entrega', 'within the delivery'],
    ['polymorph', 'tenham DV iguais ou inferiores ao seu nível', 'HD no higher than your Level'],
    ['portal', 'Objetos atravessam sem Mana', 'Objects teleport for free'],
    ['raise', 'imunidade a veneno e Enjoado', 'Immune to Poison and Sickened'],
    ['rust', 'buraco cúbico', "1' cube hole"],
    ['shrink', 'dados de dano de ataque', 'attack damage dice'],
    ['sleep', '1 minuto sem Concentração', "doesn't require Focus"],
    ['sprout', 'Plantas Agarram', 'Grappled'],
    ['terraform', 'mova cubos de 5 pés', "move 5' cubes"],
    ['truth', 'Gaste 1 Mana', 'spend 1 Mana'],
    ['ward', 'reduza o dano sofrido em 1d6 por Mana', '1d6 per Mana spent'],
  ])('%s preserva a regra revisada nos dois idiomas', (id, pt, en) => {
    expect(bySpell.get(id)?.description).toContain(pt);
    expect(englishSpells[id].description).toContain(en);
  });

  it('conserva os feitiços retirados como homebrew', () => {
    expect(spells.filter(({ homebrew }) => homebrew).map(({ id }) => id)).toEqual(['control', 'exalt']);
    expect(bySpell.get('morph')?.original).toBe('Disguise');
  });

	it('preserva custos, formas de entrega e Concentração das pp. 10 e 91', () => {
		expect(
			Object.fromEntries(deliveries.map(({ id, cost }) => [id, cost])),
		).toEqual({
			aura: 2,
			cone: 2,
			cube: 1,
			imbue: 0,
			glyph: 2,
			line: 2,
			remote: 0,
			sphere: 2,
			touch: 0,
		});
		expect(castingRules.join(' ')).toMatch(
			/teste de resistência que falhou por 5 ou mais/,
		);
		expect(castingRules.join(' ')).toMatch(
			/primeira vez em cada Rodada que um Ser involuntário/,
		);
		expect(castingRules.join(' ')).toMatch(/1d6 por ponto de Mana/);
		expect(
			deliveries.find(({ id }) => id === 'imbue')?.description,
		).toContain('1 Mana para conjurar contra um alvo atingido');
		expect(deliveries.find(({ id }) => id === 'line')?.upcast).toContain(
			'dobram o custo',
		);
		expect(bySpell.get('enchant')?.upcast).toMatch(
			/100 ouros por ponto de Mana/,
		);
		expect(bySpell.get('polymorph')?.duration).toContain(
			'1 Mana nos seus turnos mesmo para alvos voluntários',
		);
		expect(bySpell.get('ward')?.duration).toContain('1 Mana por alvo');
		expect(bySpell.get('ward')?.description).toContain('1d6 por Mana');
		expect(trinketSuggestions.map(({ options }) => options.length)).toEqual(
			[20, 20, 20, 20],
		);
	});

	// Nas duas colunas da p. 91, as medidas da entrega e os modificadores de custo ficam em blocos diferentes.
	it.each([
		[
			'aura',
			2,
			/raio de 10 pés a partir de você.*alvos à sua escolha/i,
			/targets of your choice within a 10-foot radius of you/i,
			/\+1 mana a cada 5 pés adicionais de raio/i,
			/\+1 mana per additional 5 feet of radius/i,
		],
		[
			'cone',
			2,
			/cone de 15 pés à sua frente/i,
			/15-foot cone in front of you/i,
			/\+2 mana a cada 5 pés adicionais de comprimento/i,
			/\+2 mana per additional 5 feet of length/i,
		],
		[
			'cube',
			1,
			/cubo visível de 5 pés de lado/i,
			/visible 5-foot cube/i,
			/\+1 mana por cubo adicional de 5 pés de lado/i,
			/\+1 mana per additional 5-foot cube/i,
		],
		[
			'imbue',
			0,
			/arma a alcance distante.*1 mana.*um alvo atingido.*teste de ataque como teste de conjuração.*armadura ao dano combinado uma única vez/i,
			/weapon within far.*1 mana.*one target it hit.*attack check as the cast check.*apply armor once to the combined damage/i,
		],
		[
			'glyph',
			2,
			/glifo de 5 pés em local sem outro glifo a distância imediata.*quando você decidir.*cubo de 5 pés de lado a partir dele.*desaparece/i,
			/5-foot glyph where no other glyph is close.*when you choose.*5-foot cube.*glyph disappears/i,
		],
		[
			'line',
			2,
			/5 pés de largura, 30 de comprimento e 10 de altura/i,
			/5 feet wide, 30 feet long, and 10 feet tall/i,
			/\+1 mana a cada 10 pés adicionais de comprimento.*cada 5 pés.*largura ou à altura dobram o custo/i,
			/\+1 mana per additional 10 feet of length.*width or height by 5 feet doubles the cost/i,
		],
		[
			'remote',
			0,
			/efeito ambiental sobre um alvo ou dispara contra ele/i,
			/ambience on or a bolt at a target/i,
			/\+1 mana por alvo adicional/i,
			/\+1 mana per additional target/i,
		],
		[
			'sphere',
			2,
			/esfera visível de raio de 5 pés/i,
			/visible sphere with a 5-foot radius/i,
			/\+1 mana a cada 5 pés adicionais de raio/i,
			/\+1 mana per additional 5 feet of radius/i,
		],
		[
			'touch',
			0,
			/você mesmo ou um alvo a distância imediata/i,
			/close target or yourself/i,
		],
	] as const)(
		'confronta alvos, dimensões, custo e amplificação de %s',
		(
			id,
			cost,
			effectPt,
			effectEn,
			upcastPt?: RegExp,
			upcastEn?: RegExp,
		) => {
			const pt = deliveries.find((delivery) => delivery.id === id);
			const en = englishDeliveries.find((delivery) => delivery.id === id);
			expect(pt?.cost).toBe(cost);
			expect(en?.cost).toBe(cost);
			expect(pt?.description).toMatch(effectPt);
			expect(en?.description).toMatch(effectEn);
			if (upcastPt && upcastEn) {
				expect(pt?.upcast).toMatch(upcastPt);
				expect(en?.upcast).toMatch(upcastEn);
			} else {
				expect(pt?.upcast).toBeUndefined();
				expect(en?.upcast).toBeUndefined();
			}
		},
	);

	it.each([
		[
			/conjurar é uma ação.*mãos abertas ou.*foco/i,
			/casting uses an action.*hands must be open or.*hold a trinket/i,
		],
		[
			/escolha primeiro a forma de entrega.*determina os alvos e o custo.*qualquer parte dele estiver dentro da área/i,
			/choose a delivery to determine the targets and its cost.*any part of it is inside the targetable area/i,
		],
		[
			/dano ou aplicar o efeito sem custo adicional de mana, ou ambos por 1 mana/i,
			/either damage or the spell effect at no extra mana cost, or both for 1 mana/i,
		],
		[
			/dano diretamente.*base de dano.*dano descrito no efeito segue as instruções do próprio efeito/i,
			/choose direct damage only when the spell has a damage base.*damage caused by the effect follows that effect/i,
		],
		[
			/gaste mana pela forma de entrega e amplificações escolhidas.*teste.*seres involuntários ou objetos complexos/i,
			/pay for the delivery and chosen upcasting.*cast check.*unwilling beings or complex objects/i,
		],
		[
			/dano inicial.*é d6.*ao conjurar, ou ao testar para manter a concentração no início do seu turno.*\+1d6 por ponto de mana/i,
			/deals d6 starting damage.*when you cast or make a check to focus at the start of your turn.*1d6 per mana/i,
		],
		[
			/role o dano uma vez para todos os alvos/i,
			/roll the damage once for all targets/i,
		],
		[
			/crítico de conjuração.*valor do atributo do teste ou aplicar o benefício de crítico do feitiço.*ganhar 1 sorte.*único benefício/i,
			/cast crit can add the check’s stat to damage or use the spell’s crit benefit.*gaining 1 luck.*choose one crit benefit/i,
		],
		[
			/conjuração é instantânea.*efeito só dura a rodada.*escolha se vai manter concentração quando conjurar/i,
			/casting is instantaneous.*lasts for the round unless you focus on it.*choose to focus when you cast/i,
		],
		[
			/concentração termina se você a abandonar.*teste de resistência que falhou por 5 ou mais.*mantiver concentração em outro efeito/i,
			/focus ends if you drop it, take damage from a Save you failed by 5 or more, or focus on another effect/i,
		],
		[
			/um ser involuntário estiver afetado.*pague 1 mana e passe em um teste de conjuração a cada rodada.*primeira vez em cada rodada que um ser involuntário se tornar alvo/i,
			/focused spell affects an unwilling being, spend 1 mana and pass a cast check each round.*first time each round an unwilling being becomes a target/i,
		],
		[
			/efeitos instantâneos mantidos com concentração.*início do seu turno/i,
			/focused instantaneous effect.*occurs at the start of your turn/i,
		],
		[
			/duração contínua dispensa concentração.*encerrada sem ação.*acaba se o ser que causou o efeito morrer/i,
			/continual effect needs no focus and can be ended without an action.*ends if the being that caused it dies/i,
		],
		[
			/glifo e imbuir.*escolha dano, efeito ou ambos, pague o custo.*resolva o teste de conjuração ao acionar/i,
			/glyph and imbue.*choose damage, effect, or both, pay the corresponding cost.*resolve the cast check when the delayed casting is triggered/i,
		],
		[
			/dado regressivo \(cd\).*cada rodada.*se cair 1.*categoria imediatamente menor.*1 em um cd4 encerra/i,
			/countdown die \(cd\) each round.*on a 1, shrink the die by one size.*1 on a cd4 ends/i,
		],
		[
			/imediata até 5 pés, próxima de 5 a 30 pés, distante acima de 30 pés e à vista na cena/i,
			/close is within 5 feet, near is 5 to 30 feet, and far is beyond 30 feet and visible within the scene/i,
		],
	])('preserva a cláusula geral %s nos dois idiomas', (pt, en) => {
		expect(castingRules.join(' ')).toMatch(pt);
		expect(englishCastingRules.join(' ')).toMatch(en);
	});

	it('aplica a categoria Próxima às cinco ocorrências de Near nos feitiços', () => {
		for (const id of ['blink', 'kinesis', 'light', 'moon', 'portal']) {
			expect(bySpell.get(id)?.description, id).toMatch(/distância Próxima|alcance Próximo/);
			expect(englishSpells[id].description, id).toMatch(/\bNear\b/);
		}
	});

	it('distingue o efeito crítico de Frostburn do efeito normal', () => {
		expect(bySpell.get('frostburn')?.description).toContain(
			'Em Chamas (d4) e perdem 10 pés de Velocidade',
		);
		expect(bySpell.get('frostburn')?.critical).toContain(
			'Substitua o efeito normal por Em Chamas (d6)',
		);
		expect(englishSpells.frostburn.critical).toMatch(
			/instead.*Burning \(d6\)/,
		);
	});
});

describe('itens alquímicos e fórmulas', () => {
	it('reconcilia compras e fórmulas nos dois sentidos com a tabela de preços', () => {
		expect(alchemyItems.map(({ id }) => id).sort()).toEqual(
			alchemyRows.map(([id]) => id).sort(),
		);
		expect(formulaMaxPrice).toBe(5000);
		const referenceEligible = alchemyRows.filter(
			([, cost]) => cost <= 5000,
		);
		expect(referenceEligible).toHaveLength(32);
		expect(eligibleFormulas.map(({ id }) => id).sort()).toEqual(
			referenceEligible.map(([id]) => id).sort(),
		);
		expect(alchemyRules.join(' ')).toMatch(
			/4 fórmulas diferentes.*5 pratas de materiais e ferramentas de alquimia equipadas/,
		);
	});

	it.each(alchemyRows)('%s custa %i cobres e ocupa 1 Espaço', (id, price) => {
		const entry = byAlchemy.get(id);
		expect(entry).toMatchObject({
			price,
			slots: 1,
			singleUse: id !== 'tindertwig',
		});
		expect(entry?.description.length).toBeGreaterThan(15);
		expect(entry?.description).not.toMatch(hasPlaceholder);
		expect(entry?.description).not.toMatch(
			/Damage Base|Target|Spell|Round|upcast/i,
		);
	});

	it('confronta o conjunto das descrições com as 86 linhas da tabela', () => {
		expect(alchemyClauses.map(([id]) => id).sort()).toEqual(
			alchemyRows.map(([id]) => id).sort(),
		);
	});

	function verifyAlchemyClauses(id: string, pt: string, en: string) {
		for (const [actual, expectations] of [
			[byAlchemy.get(id)?.description ?? '', pt],
			[englishAlchemyItems[id] ?? '', en],
		]) {
			for (const clause of expectations.split('|'))
				expect(actual.toLowerCase(), `${id}: ${clause}`).toContain(
					clause.toLowerCase(),
				);
		}
	}

	it.each(alchemyClauses)(
		'%s mantém classificação, parâmetros e limites nos dois idiomas',
		(id, page, kind, pt, en) => {
			expect(byAlchemy.get(id)).toMatchObject({ page, kind });
			verifyAlchemyClauses(id, pt, en);
		},
	);

	it.each(['acid-defoliator', 'acid-oxidizing'])(
		'%s mantém a corrosão de objetos, armaduras e armas',
		(id) => {
			verifyAlchemyClauses(
				id,
				'Alvo não for uma Relíquia|1 pé de diâmetro|1 polegada de profundidade|reduza a Armadura em 1|chegue a 0|diminua seu dado de dano em uma categoria|até ser reparada|dado já era d4|Arma é destruída',
				"Target is a non-Relic|1' circle|1-inch deep|Armor is reduced by 1|breaking at 0|damage die by one size|until repaired|damage die is a d4|it is destroyed",
			);
		},
	);

	it.each(['candle-calming', 'candle-insectbane', 'candle-restful'])(
		'%s conserva a luz da vela básica',
		(id) => {
			verifyAlchemyClauses(id, 'Imediata por 1 hora', 'Close for 1 Hour');
		},
	);

	it.each([
		'oil-basic',
		'oil-anointing',
		'oil-bladefire',
		'oil-bloodletter',
		'oil-crones-ire',
		'oil-ghostflame',
		'oil-wyrmwound',
	])('%s conserva cada aplicação do óleo básico', (id) => {
		verifyAlchemyClauses(
			id,
			'5 pés de lado|Alvo Médio ou menor|até 1 semana|lavado|pode ser incendiado|Em Chamas (Cd6, a menos que seja apagado)|Outros Seres que toquem as chamas|d6 de dano|Em Chamas (d6)|enquanto estiverem em contato|frasco cheio alimenta uma lanterna acesa por uma Jornada',
			"5' square area|Medium or smaller Target|1 week|washed off|Target can then be ignited|Burning (Cd6, unless doused)|Other Beings that touch the flames|d6 damage|Burning (d6)|while still in contact|full flask fuels a burning lantern for a Shift",
		);
	});

	it.each([
		'potion-control-beast',
		'potion-control-person',
		'potion-control-monster',
	])('%s compartilha o procedimento de controle', (id) => {
		verifyAlchemyClauses(
			id,
			'Por 1 hora|controlar com Concentração|Ser visível|Escolha o Ser|teste de resistência de Vontade|Em caso de sucesso|Enfeitiçado e sob seu controle pela duração|ordens que claramente causem dano a si mesmo|Hostil ao final',
			'Being they can see for 1 Hour|requires their Focus|Once a Being is chosen|consumer must make a Will Save|On a pass|Charmed and under their control for the duration|will not obey commands that clearly cause harm to itself|Being becomes Hostile',
		);
	});

	it.each(['torch-frigidflame', 'torch-repel-beast', 'torch-sentry'])(
		'%s conserva a luz da tocha base',
		(id) => {
			verifyAlchemyClauses(id, 'Próxima por 1 hora', 'Near for 1 Hour');
		},
	);

	it('reconcilia as 36 formas da Poção de Metamorfose com a tabela impressa', () => {
		const forms = [
			['11', 'sapo', 'toad'],
			['12', 'ovelha', 'sheep'],
			['13', 'galinha', 'chicken'],
			['14', 'raposa', 'fox'],
			['15', 'javali', 'boar'],
			['16', 'falcão', 'hawk'],
			['21', 'cabra', 'goat'],
			['22', 'rato', 'rat'],
			['23', 'texugo', 'badger'],
			['24', 'polvo', 'octopus'],
			['25', 'coelho', 'rabbit'],
			['26', 'coruja', 'owl'],
			['31', 'camelo', 'camel'],
			['32', 'cavalo', 'horse'],
			['33', 'lhama', 'llama'],
			['34', 'gato', 'cat'],
			['35', 'crocodilo', 'crocodile'],
			['36', 'vaca', 'cow'],
			['41', 'alce', 'moose'],
			['42', 'uapiti', 'elk'],
			['43', 'aranha gigante', 'giant spider'],
			['44', 'víbora', 'viper'],
			['45', 'lobo', 'wolf'],
			['46', 'símio', 'ape'],
			['51', 'golfinho', 'dolphin'],
			['52', 'pombo', 'pigeon'],
			['53', 'tigre', 'tiger'],
			['54', 'leão', 'lion'],
			['55', 'touro', 'bull'],
			['56', 'tubarão', 'shark'],
			['61', 'águia', 'eagle'],
			['62', 'urso', 'bear'],
			['63', 'elefante', 'elephant'],
			['64', 'caranguejo', 'crab'],
			['65', 'enguia elétrica', 'electric eel'],
			['66', 'tiranossauro', 'tyrannosaurus'],
		];
		for (const [die, pt, en] of forms)
			verifyAlchemyClauses(
				'potion-polymorph',
				`${die} ${pt}`,
				`${die} ${en}`,
			);
		const codes = /\b[1-6]{2}(?= [\p{L}])/gu;
		expect(
			byAlchemy.get('potion-polymorph')?.description.match(codes),
		).toEqual(forms.map(([die]) => die));
		expect(englishAlchemyItems['potion-polymorph'].match(codes)).toEqual(
			forms.map(([die]) => die),
		);
	});

	it('preserva condições gerais de uso, categorias, Ofício e Catálise nos dois idiomas', () => {
		const generalRules = [
			[
				alchemyUseRules.join(' '),
				'1 espaço|uso único|arma improvisada|Arremessável|usar Ofício|arma comparável|rolar 1 no dado de dano|recipiente quebra|Próximos, ou Distantes com Desvantagem|como parte do ataque|mesmo sem treinamento',
			],
			[
				englishAlchemyUseRules.join(' '),
				'1 Slot|single-use|Crude Weapons|can use Craft|comparable Weapon|damage roll is 1|container breaks|Near, or Far with Hinder|as part of the attack|even if untrained',
			],
			[
				alchemyRules.join(' '),
				'pelo menos metade do valor|ferramentas ou ambiente adequado|18–17: 1 prata|16–15: 20 pratas|14–13: 50 pratas|12–11: 2 ouros e 50 pratas|10–9: 5 ouros|8–7: 7 ouros e 50 pratas|6: 10 ouros|não precisam ser consecutivas|mesma Jornada até o limite total|4 fórmulas diferentes|50 pratas cada|5 pratas de materiais e ferramentas de alquimia equipadas|Catálise|Ação Usar|não conta como gastar uma Jornada',
			],
			[
				englishAlchemyRules.join(' '),
				'at least half|reasonable tools or an appropriate environment|18–17: 1 silver|16–15: 20 silver|14–13: 50 silver|12–11: 2 gold and 50 silver|10–9: 5 gold|8–7: 7 gold and 50 silver|6: 10 gold|need not take consecutive Shifts|several Items in one Shift up to the total|4 different Formulae|at most 50 silver|Alchemy Tools and spend just 5 silver|Catalyze|Use Action|does not count as spending a Shift',
			],
			[
				alchemyItemUse.Óleo,
				'Arma|até 5 munições|5 pés de lado|Pequeno a Grande|1 Jornada ou até outro óleo',
			],
			[
				englishAlchemyItemUse.Óleo.description,
				'Weapon|up to 5 rounds of ammo|5-foot square|Small to Large Being|one Shift or until another oil',
			],
			[
				alchemyItemUse.Veneno,
				'formas indicadas|acertar um ataque|1 Jornada|ocorrer primeiro',
			],
			[
				englishAlchemyItemUse.Veneno.description,
				'ways indicated|hits with an attack|one Shift|whichever is first',
			],
			[
				alchemyItemUse.Poção,
				'efeito mágico quando consumido|forma de consumo indicada na descrição',
			],
			[
				englishAlchemyItemUse.Poção.description,
				'magical effect upon consumption|Follow the method of consumption',
			],
			[alchemyItemUse.Tocha, 'Próxima por 1 hora'],
			[englishAlchemyItemUse.Tocha.description, 'Near light for 1 Hour'],
		];
		for (const [actual, expectations] of generalRules)
			for (const clause of expectations.split('|'))
				expect(actual).toContain(clause);
	});

	it('preserva variantes, usos e distinções de fonte', () => {
		expect(byAlchemy.get('toothpaste')).toMatchObject({
			kind: null,
			page: 84,
		});
		expect(byAlchemy.get('poison-basic')?.description).toMatch(
			/ingerir ou for ferido.*Cd4/,
		);
		expect(byAlchemy.get('poison-truth-serum')?.description).toMatch(
			/ingerir.*Cd8/,
		);
		expect(byAlchemy.get('potion-speed-i')?.description).toContain('5 pés');
		expect(byAlchemy.get('potion-speed-ii')?.description).toContain(
			'10 pés',
		);
		expect(byAlchemy.get('potion-speed-iii')?.description).toContain(
			'15 pés',
		);
		expect(byAlchemy.get('potion-control-person')?.description).toMatch(
			/Anões, Elfos, Humanos e Goblins/,
		);
		expect(byAlchemy.get('potion-control-monster')?.description).toMatch(
			/Dragões, Plantas, Gigantes e Mortos-Vivos/,
		);
		expect(byAlchemy.get('potion-healing-iii')?.description).toContain(
			'3d6 + 3',
		);
		expect(
			byAlchemy.get('potion-invulnerability-iii')?.description,
		).toMatch(/\+3.*1 dia/);
		expect(byAlchemy.get('potion-mana-iii')?.description).toMatch(
			/3d6 \+ 3.*Descanso/,
		);
		expect(byAlchemy.get('potion-polymorph')?.description).toMatch(
			/11 sapo.*26 coruja.*45 lobo.*66 tiranossauro/,
		);
		expect(byAlchemy.get('acid-green-slime')?.description).toMatch(
			/2 DV \(9 PV\).*2d8.*bactérias/,
		);
		expect(byAlchemy.get('homunculus-soup')?.description).toMatch(
			/1 DV \(1 PV\).*1 \(d3\).*2 \(d4\)/,
		);
	});
});

describe('paridade do catálogo em inglês', () => {
	it('traduz todos os registros sem carregar páginas ou identificadores do PDF', () => {
		expect(Object.keys(englishSpells).sort()).toEqual(
			[...spellRows.map(({ id }) => id), 'control', 'exalt'].sort(),
		);
		expect(Object.keys(englishAlchemyItems).sort()).toEqual(
			alchemyRows.map(([id]) => id).sort(),
		);
		expect(englishDeliveries.map(({ id, cost }) => [id, cost])).toEqual(
			deliveries.map(({ id, cost }) => [id, cost]),
		);
		expect(englishCastingRules).toHaveLength(castingRules.length);
		expect(englishAlchemyItems['holy-water']).not.toMatch(/homunculus/i);
		expect(
			JSON.stringify([englishSpells, englishAlchemyItems]),
		).not.toMatch(/Generated for|\bA\. ITEM\b/);
		for (const { id, critical, upcast } of spells) {
			expect(Boolean(englishSpells[id].critical)).toBe(Boolean(critical));
			expect(Boolean(englishSpells[id].upcast)).toBe(Boolean(upcast));
		}
	});
});
