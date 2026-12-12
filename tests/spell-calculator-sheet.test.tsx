// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import { SpellDeliveryCalculator } from '../apps/web/src/sheet/SpellDeliveryCalculator'
import { LanguageContext } from '../apps/web/src/sheet/language'
import { buyer } from './fixtures/purchases'
import { advancedPlayClass } from './fixtures/class-play'

afterEach(cleanup)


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
    fireEvent.click(view.getByRole('button', { name: /Congelar$/ }))
    fireEvent.click(view.getByRole('button', { name: /Cone/ }))
    expect(view.container.querySelector('.casting-total strong')?.textContent).toContain('2 Mana')
    expect(view.getByText('Excede o limite por Conjuração.').className).toBe('casting-step-limit')
    expect(view.getByRole('alert').textContent).toBe('Excede a Mana disponível.')
    expect(view.getByRole('button', { name: /Aumentar.*comprimento/i }).hasAttribute('disabled')).toBe(true)
    expect(view.getByLabelText('Comprimento').textContent).toBe('6 m')

    view.rerender(calculator('en'))
    expect(view.getByRole('button', { name: /Freeze$/ }).getAttribute('aria-pressed')).toBe('true')
    expect(view.getByRole('button', { name: /Cone/ }).getAttribute('aria-pressed')).toBe('true')
    expect(view.container.querySelector('.casting-total strong')?.textContent).toContain('2 Mana')
    expect(view.getByRole('alert').textContent).toBe('Exceeds available Mana.')
    expect(view.queryByText('Spell rules')).toBeNull()
    expect(snapshot).toEqual({ currentMana: 1, maximumMana: 4, currentHp: 4 })
    expect(view.queryByRole('button', { name: /confirm|roll|cast the spell|spend Mana/i })).toBeNull()
  })

  it('preserva a ampliação de raio entre Aura e Esfera e reinicia a medida ao mudar de formato', () => {
    const view = render(<SpellDeliveryCalculator sheet={sheet} />)
    fireEvent.click(view.getByRole('button', { name: /Congelar$/ }))
    const choose = (name: string) => fireEvent.click(view.getByRole('button', { name: new RegExp('^' + name) }))
    choose('Aura')
    fireEvent.click(view.getByRole('button', { name: /Aumentar.*Raio/i }))
    choose('Esfera')
    expect(view.container.querySelector('.casting-total strong')?.textContent).toBe('3 Mana')
    choose('Cone')
    expect(view.getByRole('button', { name: /Aumentar.*Comprimento/i }).hasAttribute('disabled')).toBe(true)
    expect(view.container.querySelector('.casting-total strong')?.textContent).toBe('2 Mana')
  })

  it('mostra o custo real do próximo passo da Linha e bloqueia acima do limite', () => {
    const hero = deriveCharacter(advancedPlayClass('wizard', 3))
    const view = render(<SpellDeliveryCalculator sheet={hero} currentMana={6} />)
    fireEvent.click(view.getByRole('button', { name: /Combustão$/ }))
    fireEvent.click(view.getByRole('button', { name: /^Linha/ }))
    const width = view.container.querySelector('[data-casting-field=width]')
    expect(view.getByLabelText('Largura').textContent).toBe('2 m')
    expect(width?.querySelector('small')?.textContent).toBe('4 m · +2 Mana')
    fireEvent.click(view.getByRole('button', { name: /Aumentar.*Largura/i }))
    expect(view.getByLabelText('Largura').textContent).toBe('4 m')
    expect(view.container.querySelector('.casting-total strong')?.textContent).toBe('4 Mana')
    expect(view.getByRole('button', { name: /Aumentar.*Largura/i }).hasAttribute('disabled')).toBe(true)
  })

  it('ordena as Formas de Entrega por custo e não permite registrar preparo se não puder concentrar', () => {
    const view = render(<SpellDeliveryCalculator sheet={sheet} currentMana={0} conditionIds={['dazed']}
      onRecordCast={() => { throw new Error('Não deveria registrar Concentração') }} />)
    fireEvent.click(view.getByRole('button', { name: /Congelar$/ }))
    const buttons = Array.from(view.container.querySelectorAll('[data-delivery-id]'))
    expect(buttons.map((button) => button.querySelector('small')?.textContent))
      .toEqual(['0 Mana', '0 Mana', '0 Mana', '1 Mana', '2 Mana', '2 Mana', '2 Mana', '2 Mana', '2 Mana'])
    fireEvent.click(view.getByRole('button', { name: /Glifo/ }))
    expect(view.getByRole('button', { name: 'Conjurar' }).hasAttribute('disabled')).toBe(true)
    expect(view.container.querySelector('.casting-stepper')).toBeNull()
  })
})
