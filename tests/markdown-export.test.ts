import { describe, expect, it } from 'vitest';
import { initialDecisions } from '@vagabond/domain/choices';
import type { Decisions } from '@vagabond/domain/choices';
import { filename, serializeMarkdown, serializeSheet } from '../apps/web/src/export/sheet';
import { buyer } from './fixtures/purchases';

describe('Markdown export', () => {
	const wizard: Decisions = {
		...buyer,
		name: 'Érica | [aventureira]',
		gender: 'feminine',
		heroClass: 'wizard',
		trainings: { 0: 'detect', 1: 'brawl' },
		perks: { initial: { id: 'resourceful' } },
		spells: {
			'class-1': 'burn',
			'class-2': 'ward',
			'class-3': 'sleep',
			'class-4': 'light',
		},
		purchases: [{ id: 'dagger', quantity: 1 }],
		weapons: [{ item: 'dagger', copy: 1, grip: '1h' }],
	};

	it('localizes the homebrew Ratman bite in both sheet formats', () => {
		const ratman = { ...wizard, ancestry: 'ratman' };
		expect(serializeMarkdown(ratman)).toContain('| Mordida Imunda | d4 |');
		expect(serializeMarkdown(ratman, true)).toContain('| Filthy Bite | d4 |');
		const exported = JSON.parse(serializeSheet(ratman, true));
		expect(exported.identidade.ancestralidade.homebrew).toBe(true);
		expect(serializeMarkdown(ratman, true)).toContain('Ratman (Homebrew)');
		expect(exported.combate.ataques).toContainEqual(
			expect.objectContaining({ name: 'Filthy Bite', grip: null }),
		);
	});

	it('exports localized character statistics, resources, weapons and spells as Markdown', () => {
		const pt = serializeMarkdown(wizard);
		expect(pt).toContain('# Érica \\| \\[aventureira\\]');
		expect(pt).toContain('Draconata (Ácido) · Maga · Nível 1');
		expect(pt).toContain('## Resistências');
		expect(pt).toContain('| Adaga | d4 |');
		expect(pt).toMatch(
			/^\| Sopro do Dragão \| 2d6! \| — \| Cone de 6 m \| — \| Fortitude \d+ ou Vontade \d+ \|$/m,
		);
		expect(pt).toMatch(
			/^\| Conjurar \| — \| — \| — \| — \| Arcanismo \d+ \|$/m,
		);
		expect(pt).toMatch(/^- \*\*Agarrar\*\*$/m);
		expect(pt).not.toContain('Um herói agarrado');
		expect(pt).toContain('### Combustão');
		expect(pt).toContain('**Mana Máx. por Feitiço** · 3');
		expect(pt).toContain('## Inventário');
		expect(pt).toContain('**Combate por turno** · 14 m · 7 quadrados');
		expect(pt).toContain('**Viagem por jornada** · 14 km');
		expect(pt).not.toContain('**Conjuração**');
		expect(pt.split('\n').filter((line) => line.startsWith('## '))).toEqual(
			[
				'## Atributos',
				'## Recursos',
				'## Velocidades',
				'## Resistências',
				'## Perícias',
				'## Ataques',
				'## Inventário',
				'## Modificadores e Sentidos',
				'## Regras dos Ataques',
				'## Habilidades',
				'## Feitiços',
			],
		);

		const en = serializeMarkdown(wizard, true);
		expect(en).toContain('Draken (Acid) · Wizard · Level 1');
		expect(en).toContain('## Saves');
		expect(en).toContain('**Combat per turn** · 35 ft · 7 squares');
		expect(en).toContain('**Travel per shift** · 14 km');
		expect(en).toContain('### Burn');
		expect(en).toContain('**Damage** · Fire');
		expect(en).toMatch(/^\| Cast \| — \| — \| — \| — \| Arcana \d+ \|$/m);
		expect(en).toMatch(/^- \*\*Grapple\*\*$/m);
		expect(en).not.toContain('A grappled Hero');
		expect(filename(wizard.name, 'md')).toBe(
			'erica-aventureira-vagabond.md',
		);
	});

	it('includes the known formulas of an alchemist', () => {
		const markdown = serializeMarkdown(
			{
				...wizard,
				heroClass: 'alchemist',
				spells: {},
				formulas: [
					'acid-basic',
					'acid-oxidizing',
					'oil-basic',
					'oil-anointing',
				],
			},
			true,
		);
		expect(markdown).toContain('## Alchemical Formulas');
		expect(markdown).toContain('### Acid, Basic');
		expect(markdown).toContain('**Requirement** · Carried Alchemy Tools');
	});

	it('exports manual records, gear notes and GM-approved gear without altering user copy', () => {
		const state: Decisions = { ...wizard, tracking: {
			hp: 3, mana: 1, currency: 127,
			conditions: [{ id: 'frightened', note: 'Sob o selo' }],
			modifiers: [{ kind: 'armor', amount: 2, note: 'Manto' }],
			gearNotes: { dagger: 'Relíquia vinculada' },
			preparations: [{ delivery: 'glyph', spell: 'burn', note: 'Ponte' }],
			customInventory: [{ id: 1, name: 'Selo do arquivo', quantity: 11, carried: 10, slots: 0, note: 'Embrulhado' }],
		} };
		const json = JSON.parse(serializeSheet(state, true));
		expect(json.recursos).toMatchObject({ pv: { atual: 3 }, mana: { atual: 1 }, armadura: 3 });
		expect(json.inventario).toMatchObject({ riqueza: { cobre: 127 }, itensPersonalizados: [{
			id: 1, nome: 'Selo do arquivo', quantidade: 11, quantidadeCarregada: 10, espacosOcupados: 1,
		}] });
		const md = serializeMarkdown(state, true);
		expect(md).toContain('**Spell preparations** · Glyph · Burn · Ponte');
		expect(md).toContain('**Armor** · +2 · Manto');
		expect(md).toContain('| Dagger · Relíquia vinculada |');
		expect(md).toContain('| Selo do arquivo · Embrulhado | 10/11 | 1 | — |');
	});

	it('rejects an incomplete character with the same validation as the JSON export', () => {
		expect(() => serializeMarkdown(initialDecisions)).toThrow('pendências');
	});
});
