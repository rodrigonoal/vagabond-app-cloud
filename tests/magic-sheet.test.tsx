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

function openPicker(container: HTMLElement, id: string) {
  const element = container.querySelector<HTMLElement>(`#${id}`)
  if (!element) throw new Error(`Missing picker ${id}`)
  const picker = within(element)
  return { picker, input: picker.getByRole('combobox') }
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
    const { input } = openPicker(view.container, 'spell-class-2')
    const knownSpell = view.getByText('Animar Objetos', { selector: 'summary strong' }).closest<HTMLDetailsElement>('details')
    expect(knownSpell).not.toBeNull()
    knownSpell!.open = true
    expect(knownSpell!.textContent).toContain('Armadura de Objetos: 0 para frágeis')
    expect(view.container.querySelector('#spell-class-2')?.getAttribute('data-selected-id')).toBe('')

    fireEvent.mouseDown(input, { button: 0 })
    const menu = within(view.getByRole('listbox'))
    expect(menu.queryByRole('option', { name: /^Animar/ })).toBeNull()
    fireEvent.click(menu.getByRole('option', { name: /^Reviver/ }))
    const { magia } = JSON.parse(view.getByTestId('export-preview').textContent ?? '{}')
    expect(magia.feiticos).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'animate', name: 'Animar Objetos' }),
      expect.objectContaining({ id: 'life', name: 'Reviver' }),
    ]))
  })

  it('apresenta a escolha redundante de um feitiço élfico obrigatório para decisão da mesa', () => {
    const view = showSheet({ ancestry: 'elf', heroClass: 'druid' })
    const { input } = openPicker(view.container, 'spell-elf')
    fireEvent.mouseDown(input, { button: 0 })
    fireEvent.click(within(view.getByRole('listbox')).getByRole('option', { name: /^Metamorfose/ }))
    expect(view.getByLabelText('Substituição de feitiço · decisão da mesa')).toBeTruthy()
  })

  it('seleciona uma fórmula elegível por vaga, sem duplicatas ou deslocar outras escolhas', () => {
    const view = showSheet({ heroClass: 'alchemist' }, true)
    const { picker, input } = openPicker(view.container, 'formula-0')
    const later = openPicker(view.container, 'formula-2')
    fireEvent.mouseDown(later.input, { button: 0 })
    fireEvent.click(view.getByRole('option', { name: /^Acid, Basic/ }))
    expect(input.getAttribute('data-choice-value')).toBe('')
    fireEvent.mouseDown(input, { button: 0 })
    const menu = view.getByRole('listbox')
    expect(menu.hasAttribute('aria-multiselectable')).toBe(false)
    expect(within(menu).queryByRole('option', { name: /^Acid, Basic/ })).toBeNull()
    expect(within(menu).queryByRole('option', { name: /^Potion, Invulnerability III/ })).toBeNull()
    fireEvent.keyDown(menu, { key: 'Escape' })
    fireEvent.click(picker.getByRole('button', { name: 'Randomize formula' }))
    const randomized = input.getAttribute('data-choice-value')
    expect(randomized).toBeTruthy()
    expect(randomized).not.toBe('acid-basic')
    fireEvent.mouseDown(input, { button: 0 })
    expect(view.queryByRole('option', { name: /^Potion, Invulnerability III/ })).toBeNull()
    fireEvent.click(view.getByRole('option', { name: 'Select', exact: true }))
    expect(later.input.getAttribute('data-choice-value')).toBe('acid-basic')
    const { alquimia } = JSON.parse(view.getByTestId('export-preview').textContent ?? '{}')
    expect(alquimia.formulas).toEqual([
      expect.objectContaining({ id: 'acid-basic', name: 'Acid, Basic', price: 5000, custoEmMateriaisCobre: 500, kind: 'Acid' }),
    ])
    expect(alquimia.formulas[0]).not.toHaveProperty('page')
    expect(alquimia.formulas[0]).not.toHaveProperty('original')
  })
})
