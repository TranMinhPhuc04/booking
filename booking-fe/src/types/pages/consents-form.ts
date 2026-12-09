export type OptionType = 'radio' | 'checkbox' | 'textarea' | 'date' | 'file' | 'text'

interface IConsentForm {
  id: string
  consent_form_id: string
  question: string
  question_type: string
  options: string[]
  status: string
  created_by_admin_id: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
  company_id: string
  position: number
  note: string | null
  is_required: boolean | null
}

// Interface để lưu trữ thông tin file với preview URL
export interface FileWithPreview {
  file: File
  previewUrl?: string
  isImage: boolean
}

// Type cho form data với các giá trị có thể có
export type FormFieldValue = string | string[] | File[] | FileWithPreview[]

// Type cho form data với previews
export type FormDataWithPreviews = Record<number, Record<string, FormFieldValue>>

// Type cho consent form data
export interface ConsentFormData {
  id?: string
  name?: string
  description?: string
  quiz_questions?: IConsentForm[]
}

// Type cho consent form array với data
export interface ConsentFormWithData {
  form: ConsentFormData
  data: Record<string, FormFieldValue>
}

export type { IConsentForm }
