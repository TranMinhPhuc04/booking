// src/components/molecules/FieldRendererMUI.tsx
import React from 'react'
import { IConsentForm, FormFieldValue, FileWithPreview } from '../../types/pages/consents-form'
import { TextFieldRenderer } from './TextField'
import { TextAreaRenderer } from './TextAreaField'
import { DateFieldRenderer } from './DateField'
import { FileFieldRenderer } from './FileField'
import { RadioRenderer } from './RadioGroup'
import { CheckboxRenderer } from './CheckboxGroup'

interface Props {
  field: IConsentForm
  value: FormFieldValue
  onChange: (id: string, value: string | string[] | File[]) => void
  error?: string
  previewData?: FormFieldValue
}

export const FieldRendererMUI: React.FC<Props> = ({ field, value, onChange, error, previewData }) => {
  switch (field.question_type) {
    case 'text':
      return <TextFieldRenderer field={field} value={value as string} onChange={onChange} error={error} />
    case 'textarea':
      return <TextAreaRenderer field={field} value={value as string} onChange={onChange} error={error} />
    case 'date':
      return <DateFieldRenderer field={field} value={value as string} onChange={onChange} error={error} />
    case 'file':
      return (
        <FileFieldRenderer
          field={field}
          value={value as File[]}
          onChange={onChange}
          error={error}
          previewData={previewData as FileWithPreview[]}
        />
      )
    case 'radio':
      return <RadioRenderer field={field} value={value as string} onChange={onChange} error={error} />
    case 'checkbox':
      return <CheckboxRenderer field={field} value={value as string[]} onChange={onChange} error={error} />
    default:
      return null
  }
}
