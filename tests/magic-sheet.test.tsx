// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import { initialDecisions } from '@vagabond/domain/choices'
import type { Decisions } from '@vagabond/domain/choices'
import { spellById } from '@vagabond/domain/abilities'
import { exportMagic } from '../apps/web/src/export/magic'
import { LanguageContext } from '../apps/web/src/sheet/language'
import { Alchemy, Magic } from '../apps/web/src/sheet/MagicSheet'
import { SpellText } from '../apps/web/src/sheet/SpellText'

afterEach(cleanup)

function showSheet(initial: Partial<Decisions>, isEnglish = false) {
  function TestSheet() {
    const [state, setState] = useState({ ...initialDecisions, ...initial })
    const sheet = deriveCharacter(state)
    const change = (patch: Partial<Decisions>) => setState((previous) => ({ ...previous, ...patch }))
    const { magic, alchemy } = exportMagic(sheet, isEnglish)
    return <LanguageContext.Provider value={isEnglish ? 'en' : 'pt'}>
      <Magic state={state} sheet={sheet} knownSheet={sheet} change={change} />
      <Alchemy state={state} sheet={sheet} change={change} />
      <output data-testid="export-preview">{JSON.stringify({ magia: magic, alquimia: alchemy })}</output>
    </LanguageContext.Provider>
  }
  return render(<TestSheet />)
}

function field(container: HTMLElement, id: string) {
  const element = container.querySelector<HTMLElement>(`#${id}`)
  if (!element) throw new Error('Missing picker ' + id)
  return element
}

function openPicker(view: ReturnType<typeof render>, id: string) {
  const trigger = field(view.container, id).querySelector<HTMLElement>('button[aria-haspopup="dialog"]')
  if (!trigger) throw new Error('Missing catalog trigger ' + id)
  fireEvent.click(trigger)
  return within(view.getByRole('dialog'))
}

describe('escolhas de magia e fórmulas na ficha', () => {
  it('apresenta as opções de Polymorph como lista e mantém a Concentração fora da lista', () => {
    const entry = spellById.get('polymorph')!
    const view = render(<LanguageContext.Provider value="en"><SpellText entry={entry} /></LanguageContext.Provider>)
    const items = view.getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0].textContent).toContain("The Beast's Speed")
    expect(items[1].textContent).toContain("The Target's HP")
    expect(view.getByText(/^You must spend/).tagName).toBe('P')
  })

  it('permite consultar feitiço conhecido, mas impede duplicar uma escolha comum', () => {
    const view = showSheet({ heroClass: 'wizard', spells: { 'class-1': 'animate' } })
    const knownSpell = openPicker(view, 'spell-class-1')
    fireEvent.click(knownSpell.getByRole('button', { name: 'Ler regras de Animar Objetos' }))
    expect(knownSpell.getByRole('article').textContent).toContain('Armadura de Objetos: 0 para frágeis')
    fireEvent.click(knownSpell.getByRole('button', { name: 'Fechar' }))
    expect(field(view.container, 'spell-class-2').dataset.selectedId).toBe('')

    const menu = openPicker(view, 'spell-class-2')
    expect(menu.queryByRole('heading', { name: 'Animar Objetos' })).toBeNull()
    fireEvent.click(menu.getByRole('button', { name: 'Escolher Reviver' }))
    const { magia } = JSON.parse(view.getByTestId('export-preview').textContent ?? '{}')
    expect(magia.feiticos).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'animate', name: 'Animar Objetos' }),
      expect.objectContaining({ id: 'life', name: 'Reviver' }),
    ]))
  })

  it('apresenta a escolha redundante de um feitiço élfico obrigatório para decisão da mesa', () => {
    const view = showSheet({ ancestry: 'elf', heroClass: 'druid' })
    const menu = openPicker(view, 'spell-elf')
    fireEvent.click(menu.getByRole('button', { name: 'Escolher Metamorfose' }))
    expect(view.getByLabelText('Substituição de feitiço · decisão da mesa')).toBeTruthy()
  })

  it('seleciona uma fórmula elegível por vaga, sem duplicatas ou deslocar outras escolhas', () => {
    const view = showSheet({ heroClass: 'alchemist' }, true)
    const first = field(view.container, 'formula-0')
    const later = field(view.container, 'formula-2')
    fireEvent.click(openPicker(view, 'formula-2').getByRole('button', { name: 'Choose Acid, Basic' }))
    expect(first.dataset.selectedId).toBe('')
    const menu = openPicker(view, 'formula-0')
    expect(menu.queryByRole('heading', { name: 'Acid, Basic' })).toBeNull()
    expect(menu.queryByRole('heading', { name: 'Potion, Invulnerability III' })).toBeNull()
    fireEvent.click(menu.getByRole('button', { name: 'Close' }))
    fireEvent.click(within(first).getByRole('button', { name: 'Randomize formula' }))
    expect(first.dataset.selectedId).toBeTruthy()
    expect(first.dataset.selectedId).not.toBe('acid-basic')
    const reopened = openPicker(view, 'formula-0')
    expect(reopened.queryByRole('heading', { name: 'Potion, Invulnerability III' })).toBeNull()
    expect(reopened.getAllByText('Current choice').length).toBeGreaterThan(0)
    expect(later.dataset.selectedId).toBe('acid-basic')
    const { alquimia } = JSON.parse(view.getByTestId('export-preview').textContent ?? '{}')
    expect(alquimia.formulas).toHaveLength(2)
    expect(alquimia.formulas).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'acid-basic', name: 'Acid, Basic', price: 5000, custoEmMateriaisCobre: 500, kind: 'Acid' }),
    ]))
    expect(alquimia.formulas[0]).not.toHaveProperty('page')
    expect(alquimia.formulas[0]).not.toHaveProperty('original')
  })
})
