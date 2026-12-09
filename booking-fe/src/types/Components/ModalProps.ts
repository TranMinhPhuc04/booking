interface IModal {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  content: string
}

export type { IModal }
