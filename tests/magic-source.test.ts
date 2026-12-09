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
// checked separately for candles and torches. Oil usage is checked by category.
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
		"d6 de dano|madeira ou plantas|Em Chamas (Cd4)|ignorando Imunidade a Ácido|plantas naturais|distância Imediata|morrem",
		"d6 damage|wood or plants|Burning (Cd4)|ignoring Acid Immunity|natural plants|Close to the target|die",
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
		"d6 de dano|de metal|Em Chamas (Cd4)|ignorando Imunidade a Ácido",
		"d6 damage|metal target|Burning (Cd4)|ignoring Acid Immunity",
	],
	[
		'adhesive',
		83,
		'Preparado',
		"objeto de até 1 espaço|adesivo ser removido",
		"object of 1 Slot or less|adhesive is removed",
	],
	[
		'alchemists-fire',
		83,
		'Explosivo',
		"d6 de dano|Em Chamas (d6)|gaste uma ação",
		"d6 damage|Burning (d6)|uses an Action",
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
		'Consumível',
		"Beba|Enjoado causado por veneno",
		"Drink|Sickened status caused by poison",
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
		83,
		'Tocha',
		"Insetos|como se estivessem Amedrontados|enquanto estiverem na Luz",
		"Insects|act as Frightened|while within the light",
	],
	[
		'candle-restful',
		84,
		'Tocha',
		"distância Imediata|Pausa sob essa luz|Vantagem|resistência de Vontade da Jornada",
		"out to Close|Breather in the light|Favor|next Will Save that Shift",
	],
	[
		'clearbreath',
		84,
		'Consumível',
		"beber|Vantagem|odores nocivos e gases|1 hora",
		"drinker|Favor on Saves|foul smells and gases|1 Hour",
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
		84,
		'Explosivo',
		"Visão no Escuro|Cego (Cd6)",
		"Darksight|Blinded (Cd6)",
	],
	[
		'frigid-azote',
		84,
		'Explosivo',
		"d6 de dano|Velocidade cai à metade|fim do próximo Turno",
		"d6 damage|Speed is halved|end of its next Turn",
	],
	[
		'gravebane',
		85,
		'Preparado',
		"obscurece a área a distância Próxima|1 minuto|vento|Mortos-Vivos na fumaça|Atordoados|ignorando Imunidade",
		"obscures the Near area|1 Minute|wind|Undead in the smoke|Dazed|ignoring Immunity",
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
		"homúnculo (p. 120)|sob controle|perícia Ofício|mesmo sangue|mais antigo morre",
		"homunculus (p. 120)|under the maker’s control|Craft Skill|same maker’s blood|oldest one dies",
	],
	[
		'ice-skin',
		85,
		'Preparado',
		"Médio ou menor|Frio Extremo|uma Jornada",
		"Medium or smaller|Bitter Cold|a Shift",
	],
	[
		'insect-repellent',
		85,
		'Preparado',
		"Médio ou menor|uma Jornada|Insetos a distância Próxima|Amedrontados",
		"Medium or Smaller Being|a Shift|insects Near it|act as Frightened",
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
		"d6 de dano|distância Imediata sofrem metade|Atordoado|fim do próprio próximo Turno",
		"d6 damage|Close Beings take half|Dazed|end of its next Turn",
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
		"incendiados|Em Chamas (Cd4|fogo ser apagado",
		"ignited|Burning (Cd4|fire is put out",
	],
	[
		'oil-anointing',
		85,
		'Óleo',
		"Armas cobertas|Prateadas",
		"Weapons coated|Silvered",
	],
	[
		'oil-bladefire',
		85,
		'Óleo',
		"luz a distância Próxima|ataques deixam o alvo Em Chamas (Cd4|fogo ser apagado",
		"sheds Near light|attacks leave the target Burning (Cd4|fire is put out",
	],
	[
		'oil-bloodletter',
		86,
		'Óleo',
		"explodir|metade dos PV ou menos|rastrear esse ser recebem Vantagem",
		"Explode|half HP or less|Checks to track that Being have Favor",
	],
	[
		'oil-crones-ire',
		86,
		'Óleo',
		"explodir|capaz de conjurar|Concentração do alvo termina",
		"Explode|capable of Casting|target’s Focus",
	],
	[
		'oil-ghostflame',
		86,
		'Óleo',
		"ignoram a Imunidade a dano|seres incorpóreos",
		"ignore damage Immunity|incorporeal Beings",
	],
	[
		'oil-wyrmwound',
		86,
		'Óleo',
		"+2 de dano|Dragão (Wyrm)",
		"+2 damage|Wyrms",
	],
	[
		'perfume',
		86,
		'Preparado',
		"distância Imediata|fragrância",
		"Close area|pleasant scent",
	],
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
		"Dragões, Plantas, Gigantes e Mortos-Vivos",
		"Plant, Giant, Undead, Wyrm",
	],
	[
		'potion-esp',
		86,
		'Poção',
		"1 hora|Telepatia a distância Distante|Concentração|Pedra densa e metal",
		"1 Hour|Telepathy out to Far|Focusing|Dense stone and metal",
	],
	[
		'potion-diminution',
		86,
		'Poção',
		"1 hora|tamanho e os dados de dano dos seus ataques diminuem um tamanho",
		"1 Hour|size and attack damage dice each decrease one size",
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
		"1 hora|nuvem de gás|solta imediatamente tudo|não pode equipar nada, atacar nem conjurar|frestas|Imune ao dano de ataques feitos sem Relíquias",
		"1 Hour|cloud of gas|immediately drop everything equipped|cannot equip anything, attack, or Cast|seep through cracks|Immune to damage from attacks made without Relics",
	],
	[
		'potion-giant-strength',
		87,
		'Poção',
		"Aumenta em um tamanho o dado de dano|não sejam à distância|uma dessas poções por vez",
		"other than Ranged attacks by one size|only one of these potions at a time",
	],
	[
		'potion-growth',
		87,
		'Poção',
		"1 hora|aumenta um tamanho|dado de dano extra|uma dessas poções por vez",
		"1 Hour|grow one size|gain one damage die|one of these potions at a time",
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
		"veste ou carrega|Invisíveis por até 1 hora|ataca ou conjura",
		"everything you wear or carry|Invisible for up to 1 Hour|attack or Cast",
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
		"1 hora|subir ou descer pelo ar|como se tivesse Voo",
		"1 Hour|ascend or descend through the air|as if by Fly",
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
		87,
		'Poção',
		"1 hora|Metamorfose|Velocidade, sentidos, Armadura, imunidades, fraquezas, ações e habilidades|não escolher uma forma",
		"1 Hour|as with Polymorph|Speed, Senses, Armor, immunities, weaknesses, Actions, and Abilities|do not choose a form",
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
		"coluna de fumaça de 10 pés|1 milha|esfera de até 60 pés|1 minuto|vento",
		"10-foot-wide column|1 mile|60-foot sphere|1 Minute|wind",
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
		88,
		'Explosivo',
		"outro item alquímico|mesmo teste de ataque|distância Imediata do alvo",
		"another Alchemical Item|same Attack Check|Close to the target",
	],
	[
		'sunrod',
		88,
		'Tocha',
		"golpear a haste|Luz até distância Próxima por uma Jornada|distância Imediata conta como luz solar",
		"when struck|Light out to Near for a Shift|within Close is Sunlight",
	],
	[
		'tanglefoot-bag',
		88,
		'Explosivo',
		"piche pegajoso|Agarra os alvos|efeito debaixo d’água",
		"sticky tar Grapples targets|no effect underwater",
	],
	[
		'thunderstone',
		88,
		'Explosivo',
		"distância Próxima do alvo fica sem ouvir|fim do próprio próximo Turno",
		"Near the target is deafened|end of its next Turn",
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
		84,
		'Tocha',
		"Luz a distância Próxima por 1 hora",
		"light out to Near for 1 Hour",
	],
	[
		'torch-frigidflame',
		89,
		'Tocha',
		"luz lunar|Frio em vez de Fogo",
		"moonlight|Cold instead of Fire",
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
		"Invisível fica visível sob essa luz",
		"Invisible things become visible in the light",
	],
	[
		'tindertwig',
		89,
		'Tocha',
		"luz a distância Próxima|não se apaga por se consumir|pode ser reutilizada",
		"Near light|does not burn out|can be reused",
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

  it('remove os feitiços retirados do catálogo', () => {
    expect(spells.filter(({ homebrew }) => homebrew)).toEqual([]);
    expect(bySpell.get('morph')?.original).toBe('Disguise');
  });

	it('preserva custos, formas de entrega e a perda de Concentração da Alpha 5 nas pp. 10 e 91', () => {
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
				'que não seja Relíquia|1 pé de diâmetro|1 polegada de profundidade|reduza a Armadura em 1|chegar a 0|reduza o dado de dano em um tamanho|até o reparo|dado já era d4|arma é destruída',
				"non-Relic|1 foot across|1 inch deep|reduce Armor by 1|destroying it at 0|damage die one size|until repaired|die was already a d4",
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
		'potion-control-beast',
		'potion-control-person',
		'potion-control-monster',
	])('%s compartilha o procedimento de controle', (id) => {
		verifyAlchemyClauses(
			id,
			'Durante 1 hora|usar uma ação ou abrir mão do movimento|mantendo Concentração|resistência de Vontade|Em caso de sucesso|Enfeitiçado e sob seu controle enquanto durar o efeito|dano a si mesmo',
			'For 1 Hour|use an Action or skip their Move and Focus|Will Save when Focus begins|On a pass|Charmed and under their control for the duration|harm itself',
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
				'1 espaço|uso único|perfil do Frasco de vidro|efeito indicado|recipiente quebra',
			],
			[
				englishAlchemyUseRules.join(' '),
				'1 Slot|single-use|Glass Bottle profile|effect specified|container breaks',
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
				'Arma|até 5 munições|5 pés de lado|Pequeno a Grande|1 Jornada ou até outro óleo|lanterna acesa por uma Jornada',
			],
			[
				englishAlchemyItemUse.Óleo.description,
				'Weapon|up to 5 rounds of ammo|5-foot square|Small to Large Being|one Shift or until another oil|lit lantern for one Shift',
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
			/homúnculo \(p\. 120\).*Ofício/,
		);
	});
});

describe('paridade do catálogo em inglês', () => {
	it('traduz todos os registros sem carregar páginas ou identificadores do PDF', () => {
		expect(Object.keys(englishSpells).sort()).toEqual(
			spellRows.map(({ id }) => id).sort(),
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
