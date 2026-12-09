import { ReactNode } from 'react'
interface IMainLayout {
  children: ReactNode
}

interface IBookingLayout extends IMainLayout {
  title: string
}

export type { IMainLayout, IBookingLayout }
