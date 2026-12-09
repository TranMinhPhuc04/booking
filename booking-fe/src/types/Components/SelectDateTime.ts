import { Moment } from 'moment'

interface ISelectDateTime {
  onClose: () => void
  onDone: (date: Moment, time: string) => void
}

export type { ISelectDateTime }
