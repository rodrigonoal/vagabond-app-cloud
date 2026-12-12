// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import { SpellDeliveryCalculator } from '../apps/web/src/sheet/SpellDeliveryCalculator'
import { LanguageContext } from '../apps/web/src/sheet/language'
import { buyer } from './fixtures/purchases'

afterEach(cleanup)

function openOptions(trigger: HTMLElement) {
  fireEvent.mouseDown(trigger, { button: 0 })
  return within(screen.getByRole('listbox'))
}

const sheet = deriveCharacter({
  ...buyer,
  heroClass: 'wizard',
  trainings: { 0: 'brawl', 1: 'detect' },
  spells: { 'class-1': 'freeze', 'class-2': 'ward', 'class-3': 'enchant', 'class-4': 'gust' },
})

describe('calculadora de magia na ficha', () => {
  it('mantém a proposta e os recursos na troca de idioma e separa limite de saldo', () => {
    const snapshot = { currentMana: 1, maximumMana: 4, currentHp: 4 }
    const calculator = (language: 'pt' | 'en') => <LanguageContext.Provider value={language}>
      <SpellDeliveryCalculator sheet={sheet} {...snapshot} />
    </LanguageContext.Provider>
    const view = render(calculator('pt'))
    fireEvent.click(openOptions(view.getByLabelText('Feitiço')).getByRole('option', { name: /Congelar/ }))
    fireEvent.click(openOptions(view.getByLabelText('Forma de Entrega')).getByRole('option', { name: /Cone/ }))
    expect(view.getByRole('status').textContent).toContain('2 Mana')
    expect(view.queryByText('Excede o limite por Conjuração.')).toBeNull()
    expect(view.getByRole('alert').textContent).toBe('Excede a Mana disponível.')
    fireEvent.change(view.getByRole('spinbutton', { name: /comprimento/i }), { target: { value: 1 } })
    expect(view.getByRole('alert').textContent).toBe('Excede o limite por Conjuração.')
    expect(view.getByRole('status').textContent).toContain('4 Mana')

    view.rerender(calculator('en'))
    expect(view.getByRole('combobox', { name: 'Spell', exact: true }).getAttribute('data-choice-value')).toBe('freeze')
    expect(view.getByRole('combobox', { name: 'Delivery', exact: true }).getAttribute('data-choice-value')).toBe('cone')
    expect(view.getByRole('status').textContent).toContain('4 Mana')
    expect(view.getByRole('alert').textContent).toBe('Exceeds the casting limit.')
    expect(view.queryByText('Spell rules')).toBeNull()
    expect(snapshot).toEqual({ currentMana: 1, maximumMana: 4, currentHp: 4 })
    expect(view.queryByRole('button', { name: /confirm|roll|cast the spell|spend Mana/i })).toBeNull()
  })

  it('ordena as Formas de Entrega por custo e não permite registrar preparo se não puder concentrar', () => {
    const view = render(<SpellDeliveryCalculator sheet={sheet} currentMana={0} conditionIds={['dazed']}
      onRecordCast={() => { throw new Error('Não deveria registrar Concentração') }} />)
    fireEvent.click(openOptions(view.getByLabelText('Feitiço')).getByRole('option', { name: /Congelar/ }))
    const delivery = view.getByRole('combobox', { name: 'Forma de Entrega' })
    expect(delivery.getAttribute('aria-disabled')).not.toBe('true')
    const menu = openOptions(delivery)
    const options = menu.getAllByRole('option').slice(1).map((option) =>
      [option.getAttribute('data-option-label'), option.querySelector('small')?.textContent].join(' · '))
    expect(options).toEqual([
      'Imbuir · 0 Mana', 'Glifo · 0 Mana', 'Remota · 0 Mana', 'Toque · 0 Mana',
      'Cubo · 1 Mana', 'Aura · 2 Mana', 'Cone · 2 Mana', 'Linha · 2 Mana', 'Esfera · 2 Mana',
    ])
    fireEvent.click(menu.getByRole('option', { name: /Glifo/ }))
    expect(view.getByRole('button', { name: 'Conjurar' }).hasAttribute('disabled')).toBe(true)
    expect(view.queryByRole('spinbutton')).toBeNull()
  })
})
