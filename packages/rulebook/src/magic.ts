import { glossary } from './glossary';
import {
	classFeatureTitles,
	editorialTitle,
	formerSpellTitles,
	perkTitles,
	spellTitles,
} from './editorial-names';

export type DamageBase =
	| 'Ácido'
	| 'Choque'
	| 'Contusão'
	| 'Fogo'
	| 'Frio'
	| 'Magia'
	| 'Veneno';

export interface Spell {
	id: string;
	name: string;
	aliases?: string[];
	original: string;
	page: number;
	damageBase: DamageBase | null;
	description: string;
	critical?: string;
	upcast?: string;
	duration: string;
	createsObject?: boolean;
	homebrew?: true;
}

type SpellDetails = Partial<
	Pick<Spell, 'id' | 'critical' | 'upcast' | 'duration' | 'createsObject' | 'homebrew'>
>;

const ordinaryDuration =
	'Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.';

function spell(
	original: string,
	name: string,
	page: number,
	damageBase: DamageBase | null,
	description: string,
	details: SpellDetails = {},
): Spell {
	const id = details.id ?? original.toLowerCase();
	const title = editorialTitle(spellTitles, id, name);
	const former = formerSpellTitles[id];
	if (former) title.aliases = [...new Set([...(title.aliases ?? []), ...former])];
	return {
		id,
		...title,
		original,
		page,
		damageBase,
		description,
		duration: ordinaryDuration,
		...details,
	};
}

const continualCrit = 'A duração passa a ser contínua.';
const minuteCrit =
	'A duração passa a ser de 1 minuto, sem exigir Concentração.';

export const spells: Spell[] = [
	spell(
		"Adhere",
		"Aderir",
		92,
		"Ácido",
		"Um limo pegajoso cobre os espaços da Forma de Entrega ou os que os alvos ocupam. Ele cria Terreno Difícil e quem estiver em contato com o limo precisa gastar uma ação para usar o Movimento. Seres com mais DV que seu nível ignoram esse terreno. O limo fixa Objetos àquilo que tocavam na conjuração. Seres com Força ou DV iguais ou inferiores ao seu nível não conseguem movê-los.",
		{
			upcast: "Aumente seu nível efetivo em 1 por ponto de Mana gasto nesta Amplificação.",
			critical: "Dobre seu nível efetivo para esta conjuração.",
		},
	),
	spell(
		'Amplify',
		'Amplificar',
		92,
		null,
		'Todo som emitido pelo Alvo fica dez vezes mais forte. Durante a duração, Alvos ficam impedidos de surpreender outras criaturas e os testes para encontrá-los pelo som que emitem têm Vantagem.',
		{ critical: continualCrit },
	),
	spell(
		"Animate",
		"Animar",
		93,
		null,
		"Anime um Item de 1 Espaço na Forma de Entrega ou carregado pelo alvo. Ele se torna um Artificial com Voo de 30 pés e usa a Armadura e os PV de Objetos. Você o controla conforme a regra de criaturas conjuradas (p. 93).",
		{
			upcast: "Aumente em 1 o limite de Espaços e o número de Itens por ponto de Mana gasto.",
		},
	),
	spell(
		'Apoplex',
		'Apoplexia',
		93,
		null,
		'O Alvo fica em Fúria durante a duração.',
		{ critical: continualCrit },
	),
	spell(
		"Aqua",
		"Água",
		93,
		null,
		"Crie ou destrua água. Encha de água ou esvazie o espaço da Entrega. Se um Ser ocupar a área, faça um teste de conjuração. Como alternativa, empurre até 5 pés um alvo Pequeno ou um Item solto de até 2 Espaços. O livro diz que você escolhe se a água permanece ou seca ao fim do efeito, mas também afirma que toda água criada permanece. Combine com a mesa qual cláusula usar.",
		{
			upcast: "Por ponto de Mana gasto, aumente em uma categoria o tamanho de alvo elegível ou em 5 pés a distância do empurrão.",
		},
	),
	spell(
		"Babble",
		"Tagarelar",
		93,
		null,
		"Controle o que o alvo diz ou o que os outros entendem ao ler algo escrito por ele. Você pode forçá-lo a falar.",
		{
			critical: "A duração passa a ser contínua.",
		},
	),
	spell(
		"Beast",
		"Fera",
		93,
		null,
		"Invoque Feras que caibam na Forma de Entrega ou no espaço livre mais próximo do alvo. A soma de DV das Feras pode chegar ao seu nível. Use a regra de criaturas conjuradas (p. 93) para comandá-las. O efeito termina cedo se você ou seus aliados as ferirem de propósito ou se elas deixarem de vê-lo como aliado.",
		{
			upcast: "Aumente seu nível efetivo em 1 por ponto de Mana gasto nesta Amplificação.",
		},
	),
	spell(
		"Bless",
		"Abençoar",
		93,
		null,
		"Objetos visados contam como Prateados e Seres visados recebem +d4 em testes de resistência. Água acumulada que for alvo se torna água benta permanentemente.",
	),
	spell(
		'Blink',
		'Lampejo',
		93,
		null,
		'O Alvo pode abrir mão do Movimento para se teleportar a um espaço vazio e visível a distância Próxima. Ele pode passar por espaços ocupados por outros Seres. Os demais espaços no trajeto precisam ser atravessáveis por ele com Movimento normal. Para abrir mão do Movimento, o Alvo precisa poder se mover e ainda não ter usado seu Movimento no Turno. Abrir mão do Movimento não gasta Velocidade.',
	),
	spell(
		"Burn",
		"Queimar",
		93,
		"Fogo",
		"O alvo fica Em Chamas (Cd4 ou até apagar). A condição dispensa Concentração.",
		{
			critical: "Use Cd6 no lugar de Cd4.",
			duration: "Cd4 ou até apagar as chamas. Sem Concentração.",
		},
	),
	spell(
		"Charm",
		"Enfeitiçar",
		93,
		null,
		"O alvo fica Enfeitiçado enquanto o feitiço durar. Se sofrer dano, o efeito termina antes.",
		{
			critical: "A duração passa a ser contínua.",
		},
	),
	spell(
		'Color',
		'Colorir',
		93,
		null,
		'Durante a duração, os Seres afetados ficam Cegos e os Objetos afetados mudam de cor.',
		{ critical: continualCrit },
	),
	spell(
		"Confuse",
		"Confundir",
		94,
		null,
		"Os alvos ficam Confusos. Um Objeto não mágico com partes móveis passa a funcionar mal e concede Vantagem nos testes de resistência que provocar.",
		{
			critical: "A duração passa a ser contínua.",
		},
	),
	spell(
		'Control',
		'Controlar',
		94,
		null,
		'Manipule Objetos afetados de maneira simples, como acionar uma alavanca ou tombar um copo. O efeito não é capaz de erguer Objetos. Seres afetados ficam Enfeitiçados e obedecem às suas ordens durante a duração. Contra um Ser com nível ou DV igual ou superior ao seu nível, o efeito falha automaticamente. O efeito acaba automaticamente se você ordenar que o Alvo cause dano a si mesmo.',
		{ upcast: 'Aumente seu nível efetivo em 1 por ponto de Mana gasto para isso nesta conjuração.', homebrew: true },
	),
	spell(
		"Cure",
		"Curar",
		94,
		null,
		"Encerre as condições Cego e Enjoado dos alvos. Eles ficam imunes a ambas enquanto o feitiço durar.",
		{
			upcast: "Os alvos recuperam d6 PV por ponto de Mana gasto.",
		},
	),
	spell(
		"Disintegrate",
		"Desintegrar",
		94,
		"Choque",
		"Destrua Itens não metálicos de até 1 Espaço que não sejam Relíquias. Todo alvo reduzido a 0 PV ou destruído por este feitiço vira cinzas.",
		{
			upcast: "Aumente em 1 o limite de Espaços por ponto de Mana gasto.",
		},
	),
	spell(
		"Dispel",
		"Dissipar",
		94,
		null,
		"Suspenda os efeitos mágicos na Forma de Entrega. Trate-os como alvos involuntários para os testes de conjuração.",
		{
			critical: "A duração se torna permanente para efeitos que não sejam Poderes de Relíquia.",
		},
	),
	spell(
		"Enchant",
		"Encantar",
		94,
		null,
		"Um Item visado na Forma de Entrega ou equipado pelo alvo conta como Relíquia enquanto o feitiço durar.",
		{
			upcast: "Uma Relíquia visada recebe Poderes de Relíquia de valor total de até 100 ouros por ponto de Mana gasto.",
		},
	),
	spell(
		"Enflesh",
		"Encarnar",
		94,
		"Ácido",
		"Tecido, pedra, metal ou madeira que não sejam Relíquias e sejam alvo viram pelos, tecidos orgânicos e ossos enquanto o feitiço durar. O feitiço também encerra efeitos de petrificação no alvo.",
		{
			critical: "A duração passa a ser contínua.",
		},
	),
	spell(
		"Erupt",
		"Erupção",
		94,
		"Fogo",
		"O magma cobre os espaços da Forma de Entrega ou dos alvos e cria Terreno Difícil. Quem estiver sobre o magma fica Em Chamas (d6) enquanto permanecer nele.",
		{
			critical: "As chamas causam d8 no lugar de d6.",
		},
	),
	spell(
		'Exalt',
		'Exaltar',
		94,
		null,
		'Os Alvos ganham +1 em cada dado de dano que causarem e nos testes de resistência de Vontade contra Amedrontado. Esse bônus é dobrado se a criatura atacada ou que exigir o teste de resistência for um Ser Infernal ou Morto-Vivo.',
		{ homebrew: true },
	),
	spell(
		"Fade",
		"Desvanecer",
		95,
		null,
		"Os alvos ficam Invisíveis. O efeito termina antes em Cd4 rodadas e também acaba para um alvo que atacar ou conjurar. Você pode gastar 1 Mana por alvo para rerrolar o dado regressivo.",
	),
	spell(
		"Fear",
		"Aterrorizar",
		95,
		null,
		"Os alvos ficam Amedrontados de um alvo à sua escolha. Se um dos afetados não puder percebê-lo ao fim do próprio turno, o efeito termina para ele.",
		{
			critical: "A duração passa a ser contínua.",
		},
	),
	spell(
		'Fog',
		'Neblina',
		95,
		'Frio',
		'Crie uma nuvem que obscurece uma área do tamanho da Forma de Entrega (mínimo de um cubo de 5 pés de lado). Ela impõe Desvantagem aos testes que dependem de enxergar um Alvo dentro da nuvem e aos testes que dependem da visão feitos por Seres dentro dela.',
	),
	spell(
		"Forge",
		"Forjar",
		95,
		null,
		"Materialize um Item sólido de até 2 Espaços e 2 ouros. Ele aparece em um espaço livre ou já segurado ou vestido pelo alvo. O Item desaparece ao fim do feitiço.",
		{
			upcast: "O valor máximo passa a 5 ouros com 1 Mana. Cada ponto adicional aumenta esse máximo em 5 ouros.",
			createsObject: true,
		},
	),
	spell(
		"Freeze",
		"Congelar",
		95,
		"Frio",
		"Escolha um efeito. Você pode congelar água acumulada na Forma de Entrega, criando Objetos de gelo com 4 PV, 1 Armadura e Fraqueza a Fogo. Também pode reduzir em 10 pés a Velocidade de alvos sem imunidade a Frio.",
		{
			createsObject: true,
		},
	),
	spell(
		"Frostburn",
		"Queimadura Fria",
		95,
		"Frio",
		"Alvos sem imunidade a Frio ficam Em Chamas (d4) e perdem 10 pés de Velocidade enquanto o efeito durar. Calor extremo encerra o efeito antes.",
		{
			critical: "Substitua o efeito normal por Em Chamas (d6).",
		},
	),
	spell(
		"Gas",
		"Gás",
		95,
		"Veneno",
		"Uma nuvem de gás preenche a Forma de Entrega, com o mínimo de um cubo de 5 pés de lado. Quem respirar dentro da nuvem fica Enjoado enquanto permanecer nela. Como efeito adicional dessa condição, também fica Vulnerável. Ventos fortes dispersam o gás.",
		{
			critical: "A nuvem dura 1 hora, salvo se for dispersa antes.",
		},
	),
	spell(
		"Goop",
		"Gosma",
		95,
		"Ácido",
		"Lodo ácido cobre a superfície mais próxima do alvo, com o mínimo de um quadrado de 5 pés de lado. O lodo cria Terreno Difícil. Quem estiver nele fica Em Chamas (d6) enquanto permanecer ali.",
		{
			critical: "Os alvos no lodo também ficam Contidos.",
		},
	),
	spell(
		'Guide',
		'Guiar',
		95,
		null,
		'Testes feitos contra o Alvo e que dependam da visão recebem Vantagem durante a duração.',
		{ critical: minuteCrit },
	),
	spell(
		"Gust",
		"Rajada",
		95,
		null,
		"Uma rajada amortece a queda de alvos Pequenos a uma velocidade segura. Como alternativa, empurre até 5 pés um alvo Pequeno ou um Item solto de até 2 Espaços.",
		{
			upcast: "Por ponto de Mana gasto, aumente em uma categoria o tamanho de alvo elegível, em 1 o limite de Espaços e em 5 pés a distância do empurrão.",
		},
	),
	spell(
		"Hold",
		"Imobilizar",
		96,
		null,
		"Seres com DV iguais ou inferiores ao seu nível ficam Paralisados. Objetos que caibam na Forma de Entrega ficam fixos. Na primeira tentativa de manipular um Objeto fixado a cada rodada, passe em um teste de conjuração ou o feitiço termina.",
		{
			upcast: "Aumente seu nível efetivo em 1 por ponto de Mana gasto nesta Amplificação.",
		},
	),
	spell(
		"Hymn",
		"Hino",
		96,
		null,
		"Encerre Em Fúria e Amedrontado nos alvos. Eles ficam imunes a ambas as condições enquanto o feitiço durar.",
		{
			upcast: "Os alvos recuperam d6 PV por ponto de Mana gasto.",
		},
	),
	spell(
		"Junk",
		"Bugiganga",
		96,
		null,
		"Desmonte um Item de até 1 Espaço que não seja Relíquia, na Forma de Entrega ou como alvo direto. O Item vira 1 prata em materiais.",
		{
			upcast: "Por ponto de Mana gasto, aumente em 1 o número de Itens e o limite de Espaços e em 5 pratas os materiais produzidos.",
		},
	),
	spell(
		"Kinesis",
		"Cinese",
		96,
		"Contusão",
		"Arremesse um alvo Pequeno e solto para um ponto a alcance Próximo dele. Seus DV ou Espaços podem chegar ao seu nível. Se o alvo atingir um Ser ou Objeto, a conjuração causa seu dano aos dois.",
		{
			upcast: "Aumente em 1 o tamanho de alvo elegível e seu nível efetivo por ponto de Mana gasto.",
		},
	),
	spell(
		"Knock",
		"Abrir",
		96,
		null,
		"Manipule os Objetos visados como se usasse a ação Usar. Se fizer isso para abrir uma fechadura, ouve-se uma batida forte a até 300 pés.",
	),
	spell(
		"Leech",
		"Sanguessuga",
		96,
		"Veneno",
		"Enquanto o feitiço durar, cada vez que ferir o alvo com Drenar vida, recupere metade dos PV que ele perdeu. O alvo também envelhece um número de anos igual a 1d6 mais o dano causado por este feitiço. A idade volta ao normal após uma Jornada.",
	),
	spell(
		"Levitate",
		"Levitar",
		96,
		null,
		"O alvo flutua até 1 pé acima de solo sólido e pode se mover como se andasse. Objetos Grandes ou maiores são inelegíveis.",
		{
			upcast: "Com 1 Mana, o alvo flutua a até 5 pés de altura. Cada ponto adicional acrescenta 5 pés.",
		},
	),
	spell(
		"Life",
		"Vida",
		96,
		null,
		"O alvo revive com 1 PV e ganha 1 ponto de Fadiga. A conjuração falha se ele morreu antes do fim do seu turno anterior ou tem 5 de Fadiga. O feitiço não cria um novo corpo. Se você mantiver Concentração, a reanimação ocorre no início do seu turno.",
		{
			upcast: "Os alvos recuperam d6 PV por ponto de Mana gasto.",
		},
	),
	spell(
		"Light",
		"Luz",
		96,
		"Fogo",
		"Os alvos emitem Luz até a distância Próxima. Você pode criar um ponto luminoso flutuante que segue um alvo para produzir a iluminação.",
		{
			critical: "Os alvos ficam Cegos (Cd4).",
		},
	),
	spell(
		"Mend",
		"Reparar",
		96,
		null,
		"Repare um Objeto de até 1 Espaço que não seja Relíquia, na Forma de Entrega ou como alvo direto. O feitiço pode remontá-lo se as partes forem mantidas juntas durante a conjuração.",
		{
			upcast: "Aumente em 1 o máximo de Espaços por ponto de Mana gasto.",
		},
	),
	spell(
		"Mirage",
		"Miragem",
		97,
		null,
		"Crie uma imagem ou efeito ilusório, intangível e estacionário, dentro da Forma de Entrega. Você controla a aparência e o som da ilusão e pode mudá-los ao manter Concentração. Faça testes de conjuração para resolver interações com a ilusão.",
		{
			createsObject: true,
		},
	),
	spell(
		'Moon',
		'Lua',
		97,
		'Frio',
		'O Alvo emite Luz Lunar até a distância Próxima durante a duração. Metamorfos ficam Em Chamas (d6) enquanto estiverem iluminados por essa Luz Lunar.',
	),
	spell(
		"Disguise",
		"Alterar Aparência",
		94,
		null,
		"Alvos que caibam inteiramente na Forma de Entrega assumem a aparência ilusória de algo do mesmo tamanho.",
		{
			id: "morph",
			critical: "A duração passa a ser contínua.",
		},
	),
	spell(
		"Mute",
		"Silenciar",
		97,
		null,
		"Os alvos ficam impedidos de produzir som. Também se impede a produção de som dentro da Forma de Entrega.",
		{
			critical: "A duração passa a ser contínua.",
		},
	),
	spell(
		"Polymorph",
		"Metamorfose",
		97,
		null,
		"Transforme os alvos que caibam na Forma de Entrega e tenham DV iguais ou inferiores ao seu nível em uma Fera com DV iguais ou inferiores ao seu nível. Os alvos usam a Velocidade, os sentidos, a Armadura, as imunidades, as fraquezas, as ações e as habilidades da Fera. Conservam seus próprios PV e, quando a forma permitir, também podem usar suas próprias ações e habilidades.",
		{
			upcast: "Aumente seu nível efetivo em 1 por ponto de Mana gasto.",
			duration: "A Concentração custa 1 Mana nos seus turnos mesmo para alvos voluntários.",
		},
	),
	spell(
		"Portal",
		"Portal",
		97,
		null,
		"Abra dois portais ligados em superfícies, cada um com o mínimo de um quadrado de 5 pés de lado. Crie o primeiro na Forma de Entrega e o segundo a alcance Próximo dele. Tudo o que couber pode passar a um espaço livre a alcance Imediato do outro portal. Objetos atravessam sem Mana. Cada Ser custa 1 Mana e exige um teste de conjuração bem-sucedido se for involuntário.",
	),
	spell(
		"Raise",
		"Erguer Mortos",
		97,
		null,
		"Escolha cadáveres que estejam na Forma de Entrega, de Seres que não sejam Artificiais nem Mortos-Vivos. A soma dos DV pode chegar ao seu nível. Eles conservam o perfil original e tornam-se Mortos-Vivos com visão no escuro e imunidade a veneno e Enjoado. Use a regra de criaturas conjuradas (p. 93) para comandá-los.",
		{
			upcast: "Aumente seu nível efetivo em 1 por ponto de Mana gasto.",
		},
	),
	spell(
		"Rust",
		"Enferrujar",
		97,
		"Ácido",
		"Objetos de metal que não sejam Relíquias enferrujam dentro da Forma de Entrega. A cada turno em que mantiver Concentração, role d6 para cada um. Com 1, ele quebra. Se for maior que Médio, abre-se um buraco cúbico de 1 pé de lado no lugar de quebrar o Objeto por inteiro.",
	),
	spell(
		'Shade',
		'Sombra',
		97,
		null,
		'A escuridão mágica envolve o Alvo até a distância Imediata durante a duração e apaga luzes comuns.',
	),
	spell(
		"Shrink",
		"Encolher",
		97,
		null,
		"Os alvos diminuem uma categoria de tamanho. Seus dados de dano de ataque também diminuem uma categoria. O feitiço falha se um alvo não couber inteiramente na Forma de Entrega antes da conjuração.",
		{
			critical: "Dura Cd6 rodadas sem Concentração.",
		},
	),
	spell(
		"Sleep",
		"Sono",
		98,
		null,
		"Deixe Inconscientes alvos conscientes cuja soma de DV seja de até 1 + seu nível. Mortos-Vivos e Seres imunes a Enfeitiçado são inelegíveis. Dura 1 minuto sem Concentração. O efeito termina antes para um alvo se ele sofrer dano ou for sacudido até acordar.",
		{
			upcast: "Aumente seu nível efetivo em 1 por ponto de Mana gasto.",
			critical: "Dobre seu nível efetivo para esta conjuração.",
			duration: "1 minuto sem Concentração. Termina antes para quem sofrer dano ou for sacudido até acordar.",
		},
	),
	spell(
		'Speak',
		'Falar',
		98,
		null,
		'O Alvo pode falar, compreender você e ser compreendido por você. Um Alvo que só ganhou a capacidade de falar com este feitiço perde a fala quando a conjuração acaba e nunca mais pode falar por meio deste feitiço.',
	),
	spell(
		"Sprout",
		"Brotar",
		98,
		"Contusão",
		"Plantas Agarram qualquer alvo que tenha ao menos metade do corpo dentro da Forma de Entrega. Use testes de conjuração para manter o agarrão com Concentração. O espaço livre dentro da Entrega vira Terreno Difícil. Plantas e fungos na Entrega amadurecem para colheita.",
	),
	spell(
		"Tempo",
		"Ritmo",
		98,
		null,
		"Aumente ou reduza a Velocidade dos alvos em 5 pés enquanto o feitiço durar.",
		{
			upcast: "Cada ponto de Mana gasto acrescenta mais 5 pés ao ajuste escolhido.",
			critical: "Dura 1 minuto sem Concentração.",
		},
	),
	spell(
		"Terraform",
		"Moldar Terreno",
		98,
		"Contusão",
		"Molde terra e pedra soltas na Forma de Entrega ou no espaço que o alvo estiver tocando. Crie ou remova Terreno Difícil a alcance Imediato ou escave e mova cubos de 5 pés para espaços livres a alcance Próximo. Você pode repetir o efeito sempre que mantiver Concentração.",
	),
	spell(
		"Truth",
		"Verdade",
		98,
		null,
		"Os alvos ficam incapazes de mentir de propósito. Gaste 1 Mana para obrigar um alvo a responder a uma pergunta. Palavras falsas por escrito ficam destacadas dentro da Forma de Entrega.",
	),
	spell(
		"Ward",
		"Proteção",
		98,
		null,
		"Os alvos recebem +1 de Armadura. Quando um alvo sofrer dano de um ataque ou conjuração, você pode gastar Mana e fazer um teste de conjuração. Se passar, reduza o dano sofrido em 1d6 por Mana gasto.",
		{
			duration: "Manter a Concentração custa 1 Mana por alvo, inclusive voluntários.",
		},
	),
	spell(
		'Zap',
		'Eletrocutar',
		98,
		'Choque',
		'O Alvo fica Atordoado durante a duração se puder sofrer dano de choques.',
		{
			critical:
				'O Alvo fica Paralisado durante a duração em lugar de Atordoado.',
		},
	),	spell(
		"Doom",
		"Flagelo",
		94,
		null,
		"Os alvos ficam impedidos de recuperar PV.",
		{
			critical: "Os alvos também ficam Vulneráveis.",
		},
	),
	spell(
		"Hand",
		"Mão Etérea",
		95,
		"Contusão",
		"Conjure apêndices etéreos flutuantes que caibam na Forma de Entrega ou tenham o tamanho de uma mão humana. Use a regra de criaturas conjuradas (p. 93) para controlá-los. A mão tem Velocidade terrestre 0 e Voo de 30 pés. Pode servir de montaria se tiver tamanho adequado.",
		{
			upcast: "Conjure mais um apêndice por ponto de Mana gasto.",
		},
	),
	spell(
		"Missile",
		"Projéteis Arcanos",
		97,
		"Magia",
		"Dispare um projétil mágico por dado de dano. Use dados uma categoria menores e escolha um alvo para cada projétil. Este feitiço dispensa teste de conjuração.",
	),
];

export const castingRules = [
	'Conjurar é uma Ação. Mantenha as duas mãos abertas ou segure um Foco. Escolha primeiro a Forma de Entrega, que determina os Alvos e o custo. Você pode atingir um Ser se qualquer parte dele estiver dentro da área.',
	'Escolha causar dano ou aplicar o efeito sem custo adicional de Mana, ou ambos por 1 Mana. Para escolher causar dano diretamente, o feitiço precisa ter uma base de dano. O dano descrito no efeito segue as instruções do próprio efeito. Gaste Mana pela Forma de Entrega e amplificações escolhidas. Faça um teste da perícia de conjuração da fonte contra Seres involuntários ou Objetos complexos, como armadilhas.',
	'O dano inicial de um feitiço com base de dano é d6. Ao conjurar, ou ao testar para manter a Concentração no início do seu Turno, você pode amplificar o dano em +1d6 por ponto de Mana gasto para isso. Role o dano uma vez para todos os Alvos. Um crítico de conjuração pode acrescentar ao dano o valor do atributo do teste ou aplicar o benefício de crítico do feitiço. Como em outros testes, ganhar 1 Sorte é uma alternativa. Escolha um único benefício de crítico.',
	'A conjuração é instantânea, e por padrão o efeito só dura a Rodada, salvo se você mantiver Concentração nele. Escolha se vai manter Concentração quando conjurar. A Concentração termina se você a abandonar, se sofrer dano em um teste de resistência que falhou por 5 ou mais ou se mantiver Concentração em outro efeito.',
	`Quando um Ser involuntário estiver afetado por um feitiço mantido com Concentração, pague 1 Mana e passe em um teste de conjuração a cada Rodada para manter a Concentração. Faça o mesmo na primeira vez em cada Rodada que um Ser involuntário se tornar Alvo. Efeitos instantâneos mantidos com Concentração, como a reanimação de ${spellTitles.life}, acontecem no início do seu Turno.`,
	'Uma duração contínua dispensa Concentração e pode ser encerrada sem Ação. Pela regra geral, ela também acaba se o Ser que causou o efeito morrer.',
	'Nas Formas de Entrega Glifo e Imbuir, escolha dano, efeito ou ambos, pague o custo correspondente e resolva o teste de conjuração ao acionar o feitiço, depois da aplicação inicial.',
	'Um dado regressivo (Cd) é rolado a cada Rodada. Se cair 1, use o dado da categoria imediatamente menor. O resultado 1 em um Cd4 encerra a contagem. Distâncias: Imediata até 5 pés, Próxima de 5 a 30 pés, Distante acima de 30 pés e à vista na Cena.',
];

export const deliveries = [
	{
		id: 'aura',
		name: 'Aura',
		cost: 2,
		description:
			'Raio de 10 pés a partir de você. Afeta os Alvos à sua escolha na área.',
		upcast: '+1 Mana a cada 5 pés adicionais de raio.',
	},
	{
		id: 'cone',
		name: 'Cone',
		cost: 2,
		description: 'Cone de 15 pés à sua frente.',
		upcast: '+2 Mana a cada 5 pés adicionais de comprimento.',
	},
	{
		id: 'cube',
		name: 'Cubo',
		cost: 1,
		description: 'Cubo visível de 5 pés de lado.',
		upcast: '+1 Mana por cubo adicional de 5 pés de lado.',
	},
	{
		id: 'imbue',
		name: 'Imbuir',
		cost: 0,
		description:
			'Imbua uma Arma a alcance Distante. Quando ela acertar, você pode gastar 1 Mana para conjurar contra um alvo atingido. Use o teste de ataque como teste de conjuração. Aplique a Armadura ao dano combinado uma única vez.',
	},
	{
		id: 'glyph',
		name: 'Glifo',
		cost: 2,
		description:
			'Crie um glifo de 5 pés em local sem outro glifo a distância Imediata. Quando você decidir, o feitiço é conjurado como um Cubo de 5 pés de lado a partir dele. Em seguida o glifo desaparece.',
	},
	{
		id: 'line',
		name: 'Linha',
		cost: 2,
		description:
			'Linha de 5 pés de largura, 30 de comprimento e 10 de altura.',
		upcast: '+1 Mana a cada 10 pés adicionais de comprimento. Cada 5 pés acrescentados à largura ou à altura dobram o custo.',
	},
	{
		id: 'remote',
		name: 'Remota',
		cost: 0,
		description:
			'Cria um efeito ambiental sobre um Alvo ou dispara contra ele.',
		upcast: '+1 Mana por Alvo adicional.',
	},
	{
		id: 'sphere',
		name: 'Esfera',
		cost: 2,
		description: 'Esfera visível de raio de 5 pés.',
		upcast: '+1 Mana a cada 5 pés adicionais de raio.',
	},
	{
		id: 'touch',
		name: 'Toque',
		cost: 0,
		description: 'Você mesmo ou um Alvo a distância Imediata.',
	},
];

export const trinketRules = [
	'Conjure com as duas mãos livres ou com um Foco em mãos. O Foco da lista de equipamento ocupa uma mão. Os exemplos de Focos arcanos, divinos, ocultos e primais são escolhas de aparência.',
	`${perkTitles.gish} permite usar armas empunhadas como Focos. ${perkTitles.athame} permite usar a adaga designada no ritual. ${perkTitles.cardistry} permite usar um baralho, e ${perkTitles['harmonic-resonance']} permite usar um instrumento musical.`,
];

export const trinketSuggestions = [
	{
		name: 'Arcano',
		options: [
			'Varinha',
			'Chapéu pontudo',
			'Dados poliédricos',
			'Sais de invocação',
			'Orbe de contemplação',
			'Lanterna de luz verde-azulada',
			'Magnetita misteriosa',
			'Dado de vinte faces',
			'Estatuetas carbonizadas',
			'Cubo rúnico',
			'Lótus negro antigo',
			'Feixe de chaves',
			'Faixa de estudioso',
			'Coroa da loucura',
			'Pincel',
			'Caleidoscópio',
			'Ábaco',
			'Cachimbo',
			'Pote de lodo primordial',
			'Leque de penas de coruja',
		],
	},
	{
		name: 'Divino',
		options: [
			'Símbolo sagrado',
			'Contas de oração',
			'Cajado consagrado',
			'Bolsa de especiarias',
			'Ônfalo',
			'Anel élfico antigo',
			'Cálice dourado',
			'Cristal luminoso',
			'Figura sagrada de papel',
			'Lágrima de dragão',
			'Pena sagrada',
			'Vaso de chama do altar',
			'Pedra de local sagrado',
			'Vegetal em água benta',
			'Ponta de lança ensanguentada',
			'Pano embebido em sangue',
			'Olho petrificado de unicórnio',
			'Relógio de sol de mão',
			'Dente de um pacificador',
			'Livro de profecia',
		],
	},
	{
		name: 'Oculto',
		options: [
			'Runa indecifrável',
			'Fragmento de meteoro rosa',
			'Concha de caracol pútrido',
			'Máscara assombrosa',
			'Amuleto triangular com olho',
			'Tomo de pessoas mortas',
			'Cadáver prateado de roedor',
			'Cérebro aberrante em um frasco',
			'Fêmur rachado',
			'Frasco de sangue de demônio',
			'Carretel de arame farpado',
			'Frasco de tinta sanguinolenta',
			'Pequena efígie humanoide',
			'Papel de parede amarelo',
			'Ovo morto de cocatriz',
			'Trapezoedro brilhante',
			'Mão mumificada',
			'Coroa de serpentes',
			'Máscara de pedra inquietante',
			'Pedra angular bizarra',
		],
	},
	{
		name: 'Primal',
		options: [
			'Totem',
			'Bolsa de ossos animais',
			'Cristal primordial',
			'Pedras de marco',
			'Máscara de osso ou madeira',
			'Ramo de visco',
			'Galhadas',
			'Inseto em âmbar',
			'Cadáver de um criptídeo minúsculo',
			'Ábaco de madeira de ent',
			'Pena de roca',
			'Mecha de cabelo que muda de cor',
			'Flauta que ecoa',
			'Nozes de árvore sagrada',
			'Salgueiro dos desejos',
			'Colar de pedras rúnicas',
			'Banana e figos petrificados',
			'Medalhão de lobo',
			'Frasco de água de sereia',
			'Sapato de duende doméstico',
		],
	},
];

export const spellReferences = {
	controlledBeings:
		'Para comandar Seres animados ou conjurados, use sua ação ou abra mão do Movimento. A cada rodada, todos podem se mover e um pode agir. Cada ação adicional custa 1 Mana. Os Seres usam sua perícia de conjuração nos testes de perícia e de resistência.',
	objectArmor:
		'Armadura de Objetos: 0 para frágeis (tecido, papel, cristal, vidro), 1 para leves (pele, couro, madeira), 2 para médios (osso, cota de malha, pedra, madeira), 3 para metal pesado, 4 para metal denso (+1), 5 para metal titânico (+2) e 6 para metal quase indestrutível (+3). PV por tamanho: Pequeno 1, Médio 4, Grande 16, Enorme 50, Gigante 200, Colossal 1000. Ataques contra Objetos sem estarem equipados acertam automaticamente. Materiais inflamáveis podem ter Fraqueza a fogo e pedra a contusão, por exemplo.',
	difficultTerrain:
		'Terreno Difícil custa 2 pés de Velocidade por pé percorrido e deixa quem o atravessa Vulnerável.',
	silvered:
		'Armas Prateadas ativam a fraqueza de Seres Infernais, Licantropos e Mortos-Vivos. Dano contra uma Fraqueza ignora Armadura e Imunidade e causa um dado de dano a mais.',
};

export const objectSpellRulings = {
	aqua: {
		pt: 'Hidrocinese pode criar água. O glossário define Objeto pela ausência de senciência. A mesa decide se a água solta conta como um Objeto criado.',
		en: 'Aqua can create water. The glossary defines an Object by lack of sentience. The GM decides whether the water counts as a created Object.',
	},
	sprout: {
		pt: 'Brotar cria plantas que crescem, sem classificá-las como Objetos. A mesa decide se esse crescimento conta como criar um Objeto para Arma instantânea.',
		en: 'Sprout creates growing plants without classing them as Objects. The GM decides whether they count as created Objects for Instant Weapon.',
	},
	terraform: {
		pt: 'Geocinese pode escavar e mover cubos de terra e pedra soltas. A mesa decide se isso conta como criar um Objeto para Arma instantânea.',
		en: 'Terraform can excavate and move cubes of loose earth and stone. The GM decides whether this counts as creating an Object for Instant Weapon.',
	},
} as const;

export const castingLimitReference = {
	pt: `${glossary.casting.castMax} indica quanto de Mana se pode gastar numa única conjuração. A mesa pode precisar definir como o limite interage com descontos e pagamentos posteriores, como os de Glifo e Imbuir.`,
	en: 'Max Mana per Spell is the most Mana you can spend on one casting. The GM may need to decide how it interacts with discounts and later payments, such as those for Glyph and Imbue.',
};

export type AlchemyKind =
	| 'Ácido'
	| 'Preparado'
	| 'Explosivo'
	| 'Óleo'
	| 'Veneno'
	| 'Poção'
	| 'Tocha';

export interface AlchemyItem {
	id: string;
	name: string;
	original: string;
	page: number;
	category: 'alchemy';
	kind: AlchemyKind | null;
	price: number;
	slots: number;
	description: string;
	singleUse: boolean;
}

const silver = (amount: number) => 100 * amount;
const gold = (amount: number) => 10_000 * amount;

function alchemical(
	id: string,
	original: string,
	name: string,
	page: number,
	kind: AlchemyKind | null,
	price: number,
	description: string,
	singleUse = true,
): AlchemyItem {
	return {
		id,
		name,
		original,
		page,
		category: 'alchemy',
		kind,
		price,
		slots: 1,
		description,
		singleUse,
	};
}

const candle = 'Emite Luz a distância Imediata por 1 hora.';
const torch = 'Emite Luz a distância Próxima por 1 hora.';
const basicOil =
	'Cubra uma área de 5 pés de lado ou um Alvo Médio ou menor por até 1 semana, a menos que o óleo seja lavado. Enquanto estiver coberto, o Alvo pode ser incendiado, ficando Em Chamas (Cd6, a menos que seja apagado). Outros Seres que toquem as chamas sofrem d6 de dano e ficam Em Chamas (d6) enquanto estiverem em contato. Um frasco cheio alimenta uma lanterna acesa por uma Jornada.';
const oilWeapon =
	'Conserve os usos do óleo básico. Cubra uma Arma e acenda o óleo para ativar o efeito especial. ';
const poison =
	'Afeta quem o ingerir ou for ferido por uma Arma coberta com ele. O Alvo fica Enjoado (dano de Cd4).';
const corrosion =
	'Se o Alvo não for uma Relíquia, destrua um círculo de 1 pé de diâmetro com 1 polegada de profundidade. Se for uma Armadura, reduza a Armadura em 1 e quebre-a caso chegue a 0. Se for uma Arma, diminua seu dado de dano em uma categoria até ser reparada. Se o dado já era d4, a Arma é destruída.';
const controlPotion =
	'Por 1 hora, você pode controlar com Concentração um Ser visível de um tipo indicado abaixo. Escolha o Ser e faça um teste de resistência de Vontade. Em caso de sucesso o Ser fica Enfeitiçado e sob seu controle pela duração. Ele se recusa a seguir ordens que claramente causem dano a si mesmo e se torna Hostil ao final. ';
const polymorphForms =
	'Role dois d6 para formar o d66: o primeiro indica a dezena. 11 sapo, 12 ovelha, 13 galinha, 14 raposa, 15 javali, 16 falcão, 21 cabra, 22 rato, 23 texugo, 24 polvo, 25 coelho, 26 coruja, 31 camelo, 32 cavalo, 33 lhama, 34 gato, 35 crocodilo, 36 vaca, 41 alce, 42 uapiti, 43 aranha gigante, 44 víbora, 45 lobo, 46 símio, 51 golfinho, 52 pombo, 53 tigre, 54 leão, 55 touro, 56 tubarão, 61 águia, 62 urso, 63 elefante, 64 caranguejo, 65 enguia elétrica, 66 tiranossauro.';

export const alchemyItemUse: Record<AlchemyKind, string> = {
	Ácido: 'Substância corrosiva.',
	Preparado:
		'Substância de uso geral. Siga a descrição do Item para aplicar seu efeito.',
	Explosivo:
		'Bomba ou substância combustível. Siga a descrição do Item para aplicar seu efeito.',
	Óleo: 'Cubra uma Arma, até 5 munições, um quadrado de 5 pés de lado ou um Ser de tamanho Pequeno a Grande. A camada dura 1 Jornada ou até outro óleo ser aplicado, salvo a duração específica do Item.',
	Veneno: 'Afeta quem for exposto de uma das formas indicadas no Item. Uma Arma permanece coberta até acertar um ataque ou até passar 1 Jornada, o que ocorrer primeiro.',
	Poção: 'Um preparado com efeito mágico quando consumido. Use a forma de consumo indicada na descrição.',
	Tocha: 'Por padrão emite Luz a distância Próxima por 1 hora. A descrição do Item pode mudar esses parâmetros.',
};

export const alchemyUseRules = [
	'Um item alquímico ocupa 1 espaço e é de uso único, salvo indicação específica. Para atacar, trate-o como arma improvisada com a propriedade Arremessável. Você pode usar Ofício para o teste de ataque. Use o perfil de uma arma comparável e siga o dano e o efeito específicos do item. Armas improvisadas quebram se você rolar 1 no dado de dano. Ao arremessar o item, o recipiente quebra. Arremessável permite alcançar alvos Próximos, ou Distantes com Desvantagem. Você pode sacar o item do inventário como parte do ataque e usar essa propriedade mesmo sem treinamento.',
];

export const alchemyRules = [
	...alchemyUseRules,
	'Normalmente, fabricar custa materiais no valor de pelo menos metade do valor do Item e exige ferramentas ou ambiente adequado. Valor que você pode fabricar por Jornada, pela dificuldade de Ofício: 18–17: 1 prata, 16–15: 20 pratas, 14–13: 50 pratas, 12–11: 2 ouros e 50 pratas, 10–9: 5 ouros, 8–7: 7 ouros e 50 pratas, 6: 10 ouros. Você pode repartir o trabalho em Jornadas que não precisam ser consecutivas ou fazer vários Itens na mesma Jornada até o limite total de valor.',
	`Alquimia de nível 1 ensina 4 fórmulas diferentes com valor de até 50 pratas cada. Para fabricar uma fórmula conhecida, bastam 5 pratas de materiais e ferramentas de alquimia equipadas. ${classFeatureTitles.catalyze} permite fabricar Itens alquímicos com a Ação Usar. Fabricar com uma Ação não conta como gastar uma Jornada na atividade.`,
];

export const alchemyItems: AlchemyItem[] = [
	alchemical(
		'acid-basic',
		'Acid, Basic',
		'Ácido básico',
		83,
		'Ácido',
		silver(50),
		'O Alvo atingido sofre d6 de dano e fica Em Chamas (Cd4).',
	),
	alchemical(
		'acid-defoliator',
		'Acid, Defoliator',
		'Ácido desfolhante',
		83,
		'Ácido',
		silver(50),
		'O Alvo atingido sofre d6 de dano. Se for de madeira ou plantas, também fica Em Chamas (Cd6). Se o Alvo for um ponto, todas as plantas naturais a distância Imediata dele morrem de imediato. ' +
			corrosion,
	),
	alchemical(
		'acid-green-slime',
		'Acid, Green Slime',
		'Ácido de lodo verde',
		83,
		'Ácido',
		gold(5),
		'Contém um lodo verde: Primordial (Lodo) Médio, 2 DV (9 PV), Velocidade 0 pés (Aderência), linha de frente, Moral 12, 1 encontrado, visão às cegas (enxerga mesmo sob a condição Cego), Armadura 0, Imune a ácido e veneno, Fraco a frio e fogo e imune a Cego, Fadiga, Caído e Enjoado. Amorfo: pode entrar em espaço ocupado de apenas 1 polegada sem se espremer. Consumir (Fortitude): Seres em seu espaço ficam Em Chamas (2d8). Se morrerem assim, dissolvem-se e viram outro lodo verde. Doença Viva: luz solar, efeitos que encerram Enjoado e efeitos que matam bactérias matam o lodo.',
	),
	alchemical(
		'acid-oxidizing',
		'Acid, Oxidizing',
		'Ácido oxidante',
		83,
		'Ácido',
		silver(50),
		'O Alvo atingido sofre d6 de dano. Se for de metal, também fica Em Chamas (Cd6). ' +
			corrosion,
	),
	alchemical(
		'adhesive',
		'Adhesive',
		'Adesivo',
		83,
		'Preparado',
		silver(50),
		'Aplique a um Objeto de até 10 libras que esteja solto, sem estar equipado ou preso a uma Estrutura. O adesivo prende esse Objeto a algo que pese pelo menos 10 libras.',
	),
	alchemical(
		'alchemists-fire',
		"Alchemist's fire",
		'Fogo alquímico',
		83,
		'Explosivo',
		silver(50),
		'O líquido inflamável acende ao entrar em contato com oxigênio. O Alvo atingido sofre d6 de dano e fica Em Chamas (Cd4).',
	),
	alchemical(
		'alkahest',
		'Alkahest',
		'Alcaeste',
		83,
		'Preparado',
		silver(50),
		'Derrame sobre ou dentro de um Item alquímico. Em 1 minuto, ele volta a ser seus materiais brutos.',
	),
	alchemical(
		'antitoxin',
		'Antitoxin',
		'Antitoxina',
		83,
		'Preparado',
		silver(50),
		'O consumo encerra a condição Enjoado.',
	),
	alchemical(
		'candle-basic',
		'Candle, Basic',
		'Vela alquímica básica',
		83,
		'Tocha',
		1,
		candle,
	),
	alchemical(
		'candle-calming',
		'Candle, Calming',
		'Vela calmante',
		83,
		'Tocha',
		gold(2) + silver(50),
		candle +
			' Um aroma fresco preenche a área iluminada. Seres na Luz têm Vantagem em testes de resistência contra Em Fúria ou Amedrontado.',
	),
	alchemical(
		'candle-insectbane',
		'Candle, Insectbane',
		'Vela repelente',
		84,
		'Tocha',
		silver(1),
		candle +
			' Insetos agem como se estivessem Amedrontados enquanto estiverem na Luz.',
	),
	alchemical(
		'candle-restful',
		'Candle, Restful',
		'Vela repousante',
		84,
		'Tocha',
		gold(2) + silver(50),
		candle +
			' Um aroma acolhedor se espalha até distância Próxima. Uma vez por Jornada, um Ser que fizer uma Pausa nessa área ganha Vantagem em seu próximo Teste de resistência de Vontade nessa Jornada.',
	),
	alchemical(
		'clearbreath',
		'Clearbreath',
		'Respiração Limpa',
		84,
		'Poção',
		silver(50),
		'Quem inalar este preparado tem Vantagem em testes de resistência contra odores nocivos e gases por 1 hora.',
	),
	alchemical(
		'darksight-powder',
		'Darksight Powder',
		'Pó da Visão no Escuro',
		84,
		'Preparado',
		silver(50),
		'Brilha para quem usa Visão no Escuro a distância Imediata. É invisível à visão normal e além dessa distância. Um frasco contém pó suficiente para escrever cerca de 10 palavras.',
	),
	alchemical(
		'dwarfblind-stone',
		'Dwarfblind Stone',
		'Pedra Ofuscante',
		85,
		'Explosivo',
		gold(2),
		'Um Alvo atingido que tenha Visão no Escuro fica Cego (Cd6).',
	),
	alchemical(
		'frigid-azote',
		'Frigid Azote',
		'Azoto Frígido',
		85,
		'Explosivo',
		silver(50),
		'O Alvo atingido sofre d6 de dano e seu Velocidade cai à metade até o fim do próximo Turno dele.',
	),
	alchemical(
		'gravebane',
		'Gravebane',
		'Fumaça Antimortos',
		85,
		'Preparado',
		gold(2),
		'Encha a área de fumaça até distância Próxima por 1 minuto ou até que vento forte a disperse. Mortos-Vivos na fumaça ficam Atordoados, ignorando imunidades.',
	),
	alchemical(
		'holy-water',
		'Holy Water',
		'Água benta',
		85,
		'Preparado',
		silver(50),
		'Mortos-Vivos e Seres Infernais atingidos sofrem d6 de dano e ficam Em Chamas (Cd4).',
	),
	alchemical(
		'homunculus-soup',
		'Homunculus Soup',
		'Sopa de Homúnculo',
		85,
		'Preparado',
		gold(7) + silver(50),
		'Crie um homúnculo sob o controle do alquimista. Ele usa a perícia Ofício do alquimista em todos os testes. Se outro for criado do sangue do mesmo alquimista, o mais antigo morre. Perfil: Artificial Pequeno, 1 DV (1 PV), Velocidade 10 pés e Voo 40 pés, linha intermediária, Moral 3, 1 encontrado, Visão no Escuro e Ecolocalização, Armadura 0, Imune a veneno, Enfeitiçado e Enjoado. Mordida (ataque corpo a corpo): 1 (d3), e uma vez por dia exige Fortitude para evitar Enjoado (Cd6 Rodadas, Inconsciente até sofrer dano). Cuspir Ácido (ataque à distância, Próxima): 2 (d4) e Em Chamas (Cd4).',
	),
	alchemical(
		'ice-skin',
		'Ice Skin',
		'Pele de Gelo',
		85,
		'Preparado',
		silver(50),
		'Uma dose cobre um Ser Médio ou menor por 1 Jornada. Nesse período, protege-o de Frio Intenso.',
	),
	alchemical(
		'insect-repellent',
		'Insect Repellent',
		'Repelente de insetos',
		85,
		'Preparado',
		silver(50),
		'Cubra um Ser Médio ou menor por 1 Jornada. Durante esse tempo, insetos até distância Próxima dele agem como se estivessem Amedrontados.',
	),
	alchemical(
		'instant-rope',
		'Instant Rope',
		'Corda instantânea',
		85,
		'Preparado',
		gold(2),
		'Ao derramar, o líquido do frasco vira uma corda de 50 pés por 1 minuto e depois se desfaz em pó.',
	),
	alchemical(
		'instant-wall',
		'Instant Wall',
		'Parede instantânea',
		85,
		'Preparado',
		gold(5),
		'Crie uma parede de 10 pés de comprimento e altura e 1 pé de espessura na orientação que escolher. Ela tem 20 PV e Armadura 2. Vira pó após 1 minuto ou ao ser destruída.',
	),
	alchemical(
		'levin-shell',
		'Levin Shell',
		'Cápsula elétrica',
		85,
		'Explosivo',
		silver(50),
		'A massa elétrica solta faíscas ao contato com oxigênio. O Alvo atingido sofre d6 de dano e demais Seres a distância Imediata sofrem metade. Cada Ser que sofrer esse dano fica Atordoado até o fim do próprio próximo Turno.',
	),
	alchemical(
		'longbreath',
		'Longbreath',
		'Fôlego Longo',
		85,
		'Poção',
		silver(50),
		'Por 1 hora após inalar o conteúdo do frasco, o Ser pode prender a respiração indefinidamente enquanto não estiver Incapacitado.',
	),
	alchemical(
		'oil-basic',
		'Oil, Basic',
		'Óleo básico',
		85,
		'Óleo',
		silver(10),
		basicOil,
	),
	alchemical(
		'oil-anointing',
		'Oil, Anointing',
		'Óleo de unção',
		85,
		'Óleo',
		silver(50),
		oilWeapon +
			'A Arma conta como Prateada. ' +
			spellReferences.silvered +
			' ' +
			basicOil,
	),
	alchemical(
		'oil-bladefire',
		'Oil, Bladefire',
		'Óleo de lâmina flamejante',
		85,
		'Óleo',
		silver(50),
		oilWeapon +
			'A Arma emite Luz até distância Próxima e seus ataques deixam o Alvo Em Chamas (Cd4). ' +
			basicOil,
	),
	alchemical(
		'oil-bloodletter',
		'Oil, Bloodletter',
		'Óleo sangrador',
		86,
		'Óleo',
		gold(5),
		oilWeapon +
			'Ao acertar um Ser com metade dos PV ou menos, os dados de dano podem explodir com 1. O Ser sangra profusamente por uma Jornada, concedendo Vantagem em testes de Sobrevivência para rastreá-lo nesse período. ' +
			basicOil,
	),
	alchemical(
		'oil-crones-ire',
		"Oil, Crone's Ire",
		'Óleo da Ira da Bruxa',
		86,
		'Óleo',
		gold(5),
		oilWeapon +
			'Os dados de dano podem explodir com 1 contra um Alvo capaz de conjurar. Se o Alvo estiver mantendo a Concentração e algum dado explodir, ele perde a Concentração. ' +
			basicOil,
	),
	alchemical(
		'oil-ghostflame',
		'Oil, Ghostflame',
		'Óleo de chama espectral',
		86,
		'Óleo',
		gold(5),
		oilWeapon +
			'Seus ataques podem acertar Seres incorpóreos, como fantasmas. ' +
			basicOil,
	),
	alchemical(
		'oil-wyrmwound',
		'Oil, Wyrmwound',
		'Óleo fere-dragão',
		86,
		'Óleo',
		gold(5),
		oilWeapon +
			'Contra Seres com escamas, os dados de dano podem explodir e o dano ignora 2 de Armadura. ' +
			basicOil,
	),
	alchemical(
		'perfume',
		'Perfume (vial)',
		'Perfume (frasco)',
		86,
		'Preparado',
		silver(50),
		'Frasco de líquido em spray com aroma agradável.',
	),
	alchemical(
		'poison-basic',
		'Poison, Basic',
		'Veneno básico',
		86,
		'Veneno',
		silver(20),
		poison,
	),
	alchemical(
		'poison-deadly-nightshade',
		'Poison, Deadly Nightshade',
		'Veneno de beladona',
		86,
		'Veneno',
		gold(2),
		poison + ' Se o Alvo tiver a maldição da Licantropia, remova-a.',
	),
	alchemical(
		'poison-truth-serum',
		'Poison, Truth Serum',
		'Soro da verdade',
		86,
		'Veneno',
		gold(2),
		'O Alvo que o ingerir fica Enjoado (Cd8, incapaz de mentir de propósito).',
	),
	alchemical(
		'potion-anger-i',
		'Potion, Anger I',
		'Poção de Fúria I',
		86,
		'Poção',
		gold(2) + silver(50),
		'Quem a beber fica Em Fúria por um número de Rodadas igual à rolagem do dado regressivo (Cd4).',
	),
	alchemical(
		'potion-anger-ii',
		'Potion, Anger II',
		'Poção de Fúria II',
		86,
		'Poção',
		gold(25),
		'Quem a beber fica Em Fúria por um número de Rodadas igual à rolagem do dado regressivo (Cd6).',
	),
	alchemical(
		'potion-anger-iii',
		'Potion, Anger III',
		'Poção de Fúria III',
		86,
		'Poção',
		gold(250),
		'Quem a beber fica Em Fúria por um número de Rodadas igual à rolagem do dado regressivo (Cd8).',
	),
	alchemical(
		'potion-clairaudience',
		'Potion, Clairaudience',
		'Poção de Clariaudiência',
		86,
		'Poção',
		gold(50),
		'Por 1 hora, ouça o que Seres à sua escolha até distância Distante ouvem. Pedra densa e metal obstruem esse sentido.',
	),
	alchemical(
		'potion-clairvoyance',
		'Potion, Clairvoyance',
		'Poção de Clarividência',
		86,
		'Poção',
		gold(125),
		'Por 1 hora, veja o que outro Ser à sua escolha até distância Distante vê. Pedra densa e metal obstruem esse sentido.',
	),
	alchemical(
		'potion-control-beast',
		'Potion, Control Beast',
		'Poção de Controle de Fera',
		86,
		'Poção',
		gold(25),
		controlPotion + 'Tipo: Fera.',
	),
	alchemical(
		'potion-control-person',
		'Potion, Control Person',
		'Poção de Controle de Pessoa',
		86,
		'Poção',
		gold(250),
		controlPotion + 'Alvos: Anões, Elfos, Humanos e Goblins.',
	),
	alchemical(
		'potion-control-monster',
		'Potion, Control Monster',
		'Poção de Controle de Monstro',
		86,
		'Poção',
		gold(1250),
		controlPotion + 'Alvos: Dragões, Plantas, Gigantes e Mortos-Vivos.',
	),
	alchemical(
		'potion-esp',
		'Potion, ESP',
		'Poção de Percepção Extrassensorial',
		87,
		'Poção',
		gold(250),
		'Por 1 hora, ganhe Telepatia até distância Distante. Esse sentido permite enxergar qualquer Ser capaz de pensar, exige Concentração e é obstruído por pedra densa e metal. A Concentração termina se você a abandonar, sofrer pelo menos 5 de dano de uma vez ou manter Concentração em outro efeito.',
	),
	alchemical(
		'potion-diminution',
		'Potion, Diminution',
		'Poção de Diminuição',
		87,
		'Poção',
		gold(25),
		'Por 1 hora, seu Tamanho se torna Pequeno e seus dados de dano diminuem uma categoria (mínimo d4).',
	),
	alchemical(
		'potion-flying',
		'Potion, Flying',
		'Poção de Voo',
		87,
		'Poção',
		gold(1250),
		'Por 1 hora, ganhe Velocidade de Voo de 120 pés.',
	),
	alchemical(
		'potion-freedom',
		'Potion, Freedom',
		'Poção de Liberdade',
		87,
		'Poção',
		gold(250),
		'Por 1 hora, ganhe Imunidade a Contido e Paralisado.',
	),
	alchemical(
		'potion-gaseous-form',
		'Potion, Gaseous Form',
		'Poção de Forma Gasosa',
		87,
		'Poção',
		gold(250),
		'Por 1 hora, seu corpo vira uma nuvem de gás. Você derruba de imediato tudo o que tem equipado e fica impossibilitado de equipar Itens. Você pode se mover infiltrando-se em espaços minúsculos. Você fica impossibilitado de atacar ou conjurar e imune a todo dano de ataques que não sejam feitos com Relíquias.',
	),
	alchemical(
		'potion-giant-strength',
		'Potion, Giant Strength',
		'Poção de Força de Gigante',
		87,
		'Poção',
		gold(250),
		'Por 1 hora, seus ataques causam um dado de dano adicional e você trata rochedos como armas brancas com a propriedade Arremessável (3d6 de dano). Um Ser pode se beneficiar de até uma dessas poções por vez.',
	),
	alchemical(
		'potion-growth',
		'Potion, Growth',
		'Poção de Crescimento',
		87,
		'Poção',
		gold(175),
		'Por 1 hora, seu Tamanho aumenta uma categoria e seus ataques causam um dado de dano adicional. Um Ser pode se beneficiar de até uma dessas poções por vez.',
	),
	alchemical(
		'potion-healing-i',
		'Potion, Healing I',
		'Poção de Cura I',
		87,
		'Poção',
		gold(2) + silver(50),
		'Recupere d6 + 1 PV ao beber.',
	),
	alchemical(
		'potion-healing-ii',
		'Potion, Healing II',
		'Poção de Cura II',
		87,
		'Poção',
		gold(25),
		'Recupere 2d6 + 2 PV ao beber.',
	),
	alchemical(
		'potion-healing-iii',
		'Potion, Healing III',
		'Poção de Cura III',
		87,
		'Poção',
		gold(250),
		'Recupere 3d6 + 3 PV ao beber.',
	),
	alchemical(
		'potion-invisibility',
		'Potion, Invisibility',
		'Poção de Invisibilidade',
		87,
		'Poção',
		gold(50),
		'Você e tudo o que estiver vestindo ou carregando ficam Invisíveis por 1 hora. A invisibilidade acaba antes se você tentar ferir outro Ser.',
	),
	alchemical(
		'potion-invulnerability-i',
		'Potion, Invulnerability I',
		'Poção de Invulnerabilidade I',
		87,
		'Poção',
		gold(20),
		'Por 1 minuto, ganhe +1 de Armadura e em testes de resistência. Depois disso, não pode se beneficiar de outra Poção de Invulnerabilidade por 1 dia.',
	),
	alchemical(
		'potion-invulnerability-ii',
		'Potion, Invulnerability II',
		'Poção de Invulnerabilidade II',
		87,
		'Poção',
		gold(500),
		'Por 1 minuto, ganhe +2 de Armadura e em testes de resistência. Depois disso, não pode se beneficiar de outra Poção de Invulnerabilidade por 1 dia.',
	),
	alchemical(
		'potion-invulnerability-iii',
		'Potion, Invulnerability III',
		'Poção de Invulnerabilidade III',
		87,
		'Poção',
		gold(12_500),
		'Por 1 minuto, ganhe +3 de Armadura e em testes de resistência. Depois disso, não pode se beneficiar de outra Poção de Invulnerabilidade por 1 dia.',
	),
	alchemical(
		'potion-levitation',
		'Potion, Levitation',
		'Poção de Levitação',
		87,
		'Poção',
		gold(40),
		'Por 1 hora, mova-se verticalmente no ar como em Voo. É preciso ganhar impulso para mover-se na horizontal.',
	),
	alchemical(
		'potion-mana-i',
		'Potion, Mana I',
		'Poção de Mana I',
		87,
		'Poção',
		gold(7) + silver(50),
		'Recupere d6 + 1 Mana ao beber. Após recuperar Mana por uma dessas poções, recupere Mana com um Descanso antes de recuperar Mana assim novamente.',
	),
	alchemical(
		'potion-mana-ii',
		'Potion, Mana II',
		'Poção de Mana II',
		87,
		'Poção',
		gold(15),
		'Recupere 2d6 + 2 Mana ao beber. Após recuperar Mana por uma dessas poções, recupere Mana com um Descanso antes de recuperar Mana assim novamente.',
	),
	alchemical(
		'potion-mana-iii',
		'Potion, Mana III',
		'Poção de Mana III',
		87,
		'Poção',
		gold(50),
		'Recupere 3d6 + 3 Mana ao beber. Após recuperar Mana por uma dessas poções, recupere Mana com um Descanso antes de recuperar Mana assim novamente.',
	),
	alchemical(
		'potion-polymorph',
		'Potion, Polymorph',
		'Poção de Metamorfose',
		88,
		'Poção',
		gold(70),
		'Por 1 hora, transforme-se conforme Metamorfose. Use Velocidade, passivos, sentidos, Armadura, imunidades, fraquezas, Ações e habilidades da Fera. Mantenha seus PV e, quando possível, suas Ações e habilidades. Se você não souber que está bebendo a poção ou se não escolher uma forma, determine-a aleatoriamente. ' +
			polymorphForms,
	),
	alchemical(
		'potion-regeneration-i',
		'Potion, Regeneration I',
		'Poção de Regeneração I',
		88,
		'Poção',
		gold(5),
		'Quem consumir a poção recupera PV em quantidade igual à rolagem de um dado regressivo Cd4.',
	),
	alchemical(
		'potion-regeneration-ii',
		'Potion, Regeneration II',
		'Poção de Regeneração II',
		88,
		'Poção',
		gold(10),
		'Quem consumir a poção recupera PV em quantidade igual à rolagem de um dado regressivo Cd6.',
	),
	alchemical(
		'potion-regeneration-iii',
		'Potion, Regeneration III',
		'Poção de Regeneração III',
		88,
		'Poção',
		gold(100),
		'Quem consumir a poção recupera PV em quantidade igual à rolagem de um dado regressivo Cd8.',
	),
	alchemical(
		'potion-cold-resistance',
		'Potion, Cold Resistance',
		'Poção de Resistência a Frio',
		88,
		'Poção',
		gold(25),
		'Por 1 hora, você fica protegido contra o Frio Extremo, seus testes de resistência contra ataques e magia de frio recebem +2 e você reduz dano de frio recebido em 1 por dado de dano.',
	),
	alchemical(
		'potion-fire-resistance',
		'Potion, Fire Resistance',
		'Poção de Resistência a Fogo',
		88,
		'Poção',
		gold(25),
		'Por 1 hora, você fica protegido contra o Calor Sufocante, seus testes de resistência contra ataques e magia de fogo recebem +2 e você reduz dano de fogo recebido em 1 por dado de dano.',
	),
	alchemical(
		'potion-shock-resistance',
		'Potion, Shock Resistance',
		'Poção de Resistência a Choque',
		88,
		'Poção',
		gold(25),
		'Por 1 hora, seus testes de resistência contra Atordoado, Paralisado, ataques e magia de choque recebem +2. Reduza dano de choque recebido em 1 por dado de dano.',
	),
	alchemical(
		'potion-speed-i',
		'Potion, Speed I',
		'Poção de Velocidade I',
		88,
		'Poção',
		gold(2) + silver(50),
		'Por 1 hora, seu Velocidade aumenta em 5 pés.',
	),
	alchemical(
		'potion-speed-ii',
		'Potion, Speed II',
		'Poção de Velocidade II',
		88,
		'Poção',
		gold(7) + silver(50),
		'Por 1 hora, seu Velocidade aumenta em 10 pés.',
	),
	alchemical(
		'potion-speed-iii',
		'Potion, Speed III',
		'Poção de Velocidade III',
		88,
		'Poção',
		gold(25),
		'Por 1 hora, seu Velocidade aumenta em 15 pés.',
	),
	alchemical(
		'shriek-paste',
		'Shriek Paste',
		'Pasta estridente',
		88,
		'Preparado',
		silver(50),
		'Cubra uma área de 5 pés de lado ou um Ser Médio ou menor por até 1 semana. Ao receber Luz até distância Próxima, a pasta se cristaliza rapidamente e solta um grito audível até 300 pés por 1 minuto. Se a luz sair do alcance, o grito cessa no fim do Turno. Depois, a pasta fica inerte.',
	),
	alchemical(
		'smelling-salts',
		'Smelling Salts',
		'Sais aromáticos',
		88,
		'Preparado',
		silver(5),
		'Passe o líquido de cheiro forte sob o nariz de um Ser. Se estiver Inconsciente por sono, ele acorda de imediato.',
	),
	alchemical(
		'smoke-stick',
		'Smokestick',
		'Bastão de fumaça',
		88,
		'Preparado',
		silver(10),
		'Produz por Cd6 uma coluna de fumaça opaca de 10 pés de largura, visível a até 1 milha ao ar livre. Se arremessado em ambiente fechado, preenche uma esfera de até 60 pés.',
	),
	alchemical(
		'soap',
		'Soap',
		'Sabonete',
		88,
		'Preparado',
		2,
		'Barra perfumada de gordura e óleo para banho.',
	),
	alchemical(
		'splash-catalyst',
		'Splash Catalyst',
		'Catalisador de salpicos',
		89,
		'Explosivo',
		gold(2) + silver(50),
		'Combine com outro Item alquímico usado em ataques para aumentar sua volatilidade. Se aquele Item afetaria um único Ser, você pode escolher um ponto no mesmo alcance. Se passar no teste, todos os Seres a distância Imediata do ponto sofrem o efeito do Item como se tivessem sido atingidos por ele.',
	),
	alchemical(
		'sunrod',
		'Sunrod',
		'Bastão solar',
		89,
		'Tocha',
		silver(50),
		'Ao golpear a haste de ferro com ponta de ouro, ela emite Luz até distância Próxima por uma Jornada. A Luz a distância Imediata conta como luz solar.',
	),
	alchemical(
		'tanglefoot-bag',
		'Tanglefoot Bag',
		'Bolsa de Piche',
		89,
		'Explosivo',
		silver(50),
		'A bolsa de piche preto pegajoso estoura com o impacto. O Alvo atingido fica Contido (Cd4 Rodadas). Sem efeito debaixo d’água.',
	),
	alchemical(
		'thunderstone',
		'Thunderstone',
		'Pedra do trovão',
		89,
		'Explosivo',
		silver(50),
		'Arremesse contra um Ser ou um ponto para causar um estrondo ensurdecedor. Quem estiver a distância Próxima do Alvo não consegue ouvir até o fim do próprio próximo Turno.',
	),
	alchemical(
		'toothpaste',
		'Toothpaste',
		'Pasta de dente',
		84,
		null,
		silver(5),
		'O valor é de 5 pratas por unidade e se aplicam as regras gerais dos Itens alquímicos.',
	),
	alchemical(
		'torch-basic',
		'Torch, Basic',
		'Tocha básica',
		83,
		'Tocha',
		silver(1),
		torch,
	),
	alchemical(
		'torch-frigidflame',
		'Torch, Frigidflame',
		'Tocha de chama fria',
		89,
		'Tocha',
		gold(2),
		'Enquanto queimar, emite luz lunar e conta como fonte de gelo em lugar de fogo. ' +
			torch,
	),
	alchemical(
		'torch-repel-beast',
		'Torch, Repel Beast',
		'Tocha de repelir fera',
		89,
		'Tocha',
		gold(2),
		'A chama carmesim inquieta Feras. Enquanto queimar, Feras na Luz ficam Amedrontadas até sofrerem dano. Depois disso, uma Fera não pode ficar Amedrontada desse modo por 1 dia. ' +
			torch,
	),
	alchemical(
		'torch-sentry',
		'Torch, Sentry',
		'Tocha sentinela',
		89,
		'Tocha',
		gold(5),
		'Enquanto queimar, todos os efeitos que causam Invisibilidade ficam suspensos dentro de sua Luz. ' +
			torch,
	),
	alchemical(
		'tindertwig',
		'Torch, Tindertwig',
		'Graveto de ignição',
		89,
		'Tocha',
		silver(50),
		'O graveto de madeira acende ao ser riscado em uma superfície áspera e emite Luz até distância Próxima. Não se consome com o tempo e pode ser reutilizado com a frequência e por quanto tempo desejar.',
		false,
	),
];

export const formulaMaxPrice = silver(50);
export const eligibleFormulas = alchemyItems.filter(
	({ price }) => price <= formulaMaxPrice,
);
