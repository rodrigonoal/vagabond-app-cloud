import { expect, type Locator } from '@playwright/test'

/** Drive the actual open listbox, including popups portalled outside dialogs. */
export async function selectionOptions(trigger: Locator) {
  const control = await selectionTrigger(trigger)
  if (await control.getAttribute('aria-expanded') !== 'true') await control.click()
  await expect(control).toHaveAttribute('aria-expanded', 'true')
  const id = await control.getAttribute('aria-controls')
  if (!id) throw new Error('Open selection is missing its listbox ID')
  return trigger.page().locator(`[id=${JSON.stringify(id)}]`).getByRole('option')
}

async function selectionTrigger(trigger: Locator) {
  const id = await trigger.getAttribute('id')
  if (!id) throw new Error('Selection trigger is missing its ID')
  return trigger.page().locator(`[id=${JSON.stringify(id)}]`)
}

type Choice = string | { value?: string; label?: string; index?: number }

export async function selectChoice(trigger: Locator, choice: Choice) {
  const options = await selectionOptions(trigger)
  const value = typeof choice === 'string' ? choice : choice.value
  const option = value !== undefined ? options.and(trigger.page().locator(`[data-option-id=${JSON.stringify(value)}]`))
    : typeof choice !== 'string' && choice.label !== undefined
      ? options.and(trigger.page().locator(`[data-option-label=${JSON.stringify(choice.label)}]`))
      : options.nth(typeof choice === 'string' ? 0 : choice.index ?? 0)
  await option.scrollIntoViewIfNeeded()
  await option.click()
  await expect(option).toBeHidden()
}

export async function expectChoice(trigger: Locator, value: string | RegExp) {
  await expect(trigger).toHaveAttribute('data-choice-value', value)
}

export async function optionLabels(trigger: Locator) {
  return withSelectionOptions(trigger,
    (options) => options.evaluateAll((items) => items.map((item) => item.getAttribute('data-option-label') ?? '')))
}

export async function optionValues(trigger: Locator, enabledOnly = false) {
  return withSelectionOptions(trigger, (options) => options.evaluateAll((items, enabled) => items
    .filter((item) => !enabled || item.getAttribute('aria-disabled') !== 'true')
    .map((item) => item.getAttribute('data-option-id') ?? ''), enabledOnly))
}

export async function withSelectionOptions<T>(trigger: Locator, check: (options: Locator) => Promise<T>) {
  const control = await selectionTrigger(trigger)
  const options = await selectionOptions(control)
  const listId = await control.getAttribute('aria-controls')
  try {
    return await check(options)
  } finally {
    if (await control.getAttribute('aria-expanded') === 'true') await trigger.page().keyboard.press('Escape')
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(trigger.page().locator(`[id=${JSON.stringify(listId)}]`)).toBeHidden()
  }
}
