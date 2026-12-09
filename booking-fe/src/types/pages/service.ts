import { ICommon } from './common'

interface ServiceGroup extends ICommon {
  created_at?: string
  updated_at?: string
  deleted_at?: string
  tag?: string | null
}

export type { ServiceGroup }
