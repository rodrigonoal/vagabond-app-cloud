import { useRef, useState, type ReactNode } from 'react'
import Button from '@mui/material/Button'
import type { Decisions } from '@vagabond/domain/choices'
import type { SheetProps } from './PeopleSheet'
import { PlayDialog } from './PlayDialog'
import { useT } from './language'

export type ActivityProps = SheetProps & { close: () => void; undo?: { patch: Partial<Decisions>; preview: ReactNode } }

export function ActivityModes<T extends string>({
  modes,
  current,
  select,
}: {
  modes: [T, string][]
  current: T
  select: (id: T) => void
}) {
  return (
    <div className="activity-modes">
      {modes.map(([id, label]) => (
        <button type="button" key={id} aria-pressed={id === current} onClick={() => select(id)}>
          {label}
        </button>
      ))}
    </div>
  )
}

export function PlayActivity({
  state,
  change,
  close,
  title,
  confirm,
  undo,
  patch,
  children,
}: Omit<ActivityProps, 'sheet'> & {
  title: string
  confirm: string
  patch?: Partial<Decisions>
  children: ReactNode
}) {
  const t = useT()
  const [base] = useState(state)
  const [undoing, setUndoing] = useState(false)
  const update = undoing ? undo?.patch : patch
  const submitted = useRef(false)
  const stale = state !== base
  return (
    <PlayDialog
      title={title}
      open
      onClose={close}
      className="play-activity"
      footer={
        <>
          <Button onClick={close}>{t('Cancelar', 'Cancel')}</Button>
          <Button
            variant="contained"
            disabled={stale || !update}
            onClick={() => {
              if (submitted.current || stale || !update) return
              submitted.current = true
              change(update)
              close()
            }}
          >
            {undoing ? t('Confirmar correção', 'Confirm correction') : confirm}
          </Button>
        </>
      }
    >
      {stale ? (
        <p role="alert">
          {t(
            'A ficha mudou. Reabra para revisar os valores atuais.',
            'The sheet changed. Reopen to review current values.',
          )}
        </p>
      ) : (
        <>
          {undoing ? undo?.preview : children}
          {undo && (
            <button className="text-button" type="button" onClick={() => setUndoing(!undoing)}>
              {undoing ? t('Voltar', 'Back') : t('Desfazer última alteração', 'Undo last change')}
            </button>
          )}
        </>
      )}
    </PlayDialog>
  )
}
