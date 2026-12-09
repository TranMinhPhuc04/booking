import { Box, Typography, Button, FormControlLabel, Checkbox, useTheme } from '@mui/material'
import { FieldRendererMUI } from '@/components/Form/FieldForm'
import { useEffect, useState } from 'react'
import { bookingServices } from '@/services'
import { get } from 'lodash'
import type { IConsentForm, FileWithPreview, FormDataWithPreviews, ConsentFormData } from '@/types/consents-form'
import { ChevronRight, ChevronLeft } from 'feather-icons-react'
import { useParams, Link } from 'react-router-dom'
import html2canvas from 'html2canvas'
import ResultConsentForm from './ResultConsentForm'
import ConsentInformation from './ConsentInformation'
import { v4 as uuidv4 } from 'uuid'
import { useFormik } from 'formik'
import * as Yup from 'yup'
import { useConfig } from '@/context/ConfigContext'
import { tenantServices } from '@/services'

type FormDataType = Record<string, string | string[] | File[]>

export const ConsentForm = () => {
  const theme = useTheme()
  const { name: nameBrand } = useConfig()
  const { bookingId } = useParams()
  const [consentForms, setConsentForms] = useState<ConsentFormData[]>([])
  const [currentFormIndex, setCurrentFormIndex] = useState(0)
  const [formData, setFormData] = useState<Record<number, FormDataType>>({})
  const [formDataWithPreviews, setFormDataWithPreviews] = useState<FormDataWithPreviews>({})
  const [listHtmlData, setListHtmlData] = useState<Array<string>>([])
  const [agreeTerms, setAgreeTerms] = useState(false)
  const [isAlreadySubmit, setIsAlreadySubmit] = useState<string[]>([])
  const [indexLayout, setIndexLayout] = useState(0)
  const {
    values,
    handleChange: handleChangeInformation,
    handleSubmit: handleSubmitInformation,
    setValues,
    errors: informationErrors,
    touched: informationTouched,
    handleBlur: handleBlurInformation
  } = useFormik({
    initialValues: {
      fullName: '',
      address: '',
      dateOfBirth: '',
      email: '',
      contactNumber: ''
    },
    onSubmit: () => {
      setIndexLayout(1)
    },
    validationSchema: Yup.object({
      fullName: Yup.string().required('Full name is required'),
      address: Yup.string().required('Address is required'),
      dateOfBirth: Yup.string().required('Date of birth is required'),
      email: Yup.string().email('Invalid email address').required('Email is required'),
      contactNumber: Yup.string().required('Contact number is required')
    })
  })

  const personalFieldLabels: Record<string, string> = {
    fullName: 'Full name',
    address: 'Address city, state',
    dateOfBirth: 'Date of birth',
    email: 'Email address',
    contactNumber: 'Contact number'
  }

  const [formErrors, setFormErrors] = useState<Record<number, Record<string, string>>>({})

  const getBookingDetail = async () => {
    try {
      const response = await bookingServices.getDetailBooking(bookingId || '')

      if (response?.booking?.consentform_links?.length > 0) {
        setIsAlreadySubmit(response?.booking?.consentform_links)
      }
      if (response) {
        setValues({
          fullName: `${response.booking?.first_name || ''} ${response.booking?.last_name || ''}`.trim() || '',
          address: '',
          dateOfBirth: '',
          email: response.booking?.email || '',
          contactNumber: response.booking?.phone || ''
        })
      }
      return response?.consent_form_ids
    } catch (error) {
      console.error('Error getting booking detail:', error)
      return []
    }
  }

  const handleEditFormInReview = () => {
    setIndexLayout(0)
    setCurrentFormIndex(0)
  }

  const getConsentForms = async () => {
    const response = await bookingServices.consentBooking()
    if (response && Array.isArray(response)) {
      const listConsentFormIds = await getBookingDetail()
      const newConsentForms = response.filter((form) => listConsentFormIds?.includes(form.id))
      setConsentForms(newConsentForms)
      // Khởi tạo defaultValues cho tất cả các form
      const initialFormData = response.reduce(
        (acc, form, index) => {
          acc[index] =
            form.quiz_questions?.reduce((formAcc: FormDataType, field: IConsentForm) => {
              formAcc[field.id] = field.question_type === 'checkbox' ? [] : ''
              return formAcc
            }, {}) || {}
          return acc
        },
        {} as Record<number, FormDataType>
      )
      // sắp xếp lại quiz_question theo position
      newConsentForms.forEach((form) => {
        form.quiz_questions?.sort((a: IConsentForm, b: IConsentForm) => a.position - b.position)
      })
      // sau khi sắp xếp theo quiz_questions thì tiếp theo sắp xếp nếu is_required là true thì đẩy lên đầu
      newConsentForms.forEach((form) => {
        form.quiz_questions?.sort((a: IConsentForm, b: IConsentForm) => {
          if (a.is_required && !b.is_required) return -1
          if (!a.is_required && b.is_required) return 1
          return 0
        })
      })
      setFormData(initialFormData)
    }
  }

  const validateCurrentForm = () => {
    const currentForm = consentForms[currentFormIndex]
    if (!currentForm) return {}
    const errors: Record<string, string> = {}
    currentForm.quiz_questions?.forEach((field) => {
      if (field.is_required) {
        const value = formData[currentFormIndex]?.[field.id]
        if (value === undefined || value === '' || (Array.isArray(value) && value.length === 0)) {
          errors[field.id] = 'This field is required'
        }
      }
    })
    return errors
  }

  const handleChange = (id: string, val: string | string[] | File[]) => {
    // Xử lý tạo preview URLs cho file uploads
    let processedValue: string | string[] | File[] | FileWithPreview[] = val
    if (Array.isArray(val) && val.length > 0 && val[0] instanceof File) {
      const filesWithPreview: FileWithPreview[] = (val as File[]).map((file) => {
        const isImage = file.type.startsWith('image/')
        const previewUrl = isImage ? URL.createObjectURL(file) : undefined

        return {
          file,
          previewUrl,
          isImage
        }
      })
      processedValue = filesWithPreview
    }

    setFormData((prev) => {
      const newData = {
        ...prev,
        [currentFormIndex]: {
          ...prev[currentFormIndex],
          [id]: val // Giữ nguyên File[] cho formData
        }
      }
      return newData
    })

    setFormDataWithPreviews((prev) => {
      const newData = {
        ...prev,
        [currentFormIndex]: {
          ...prev[currentFormIndex],
          [id]: processedValue // Lưu FileWithPreview[] cho previews
        }
      }
      return newData
    })

    setFormErrors((prev) => {
      if (prev[currentFormIndex]?.[id]) {
        const newErrors = { ...prev[currentFormIndex] }
        delete newErrors[id]
        return { ...prev, [currentFormIndex]: newErrors }
      }
      return prev
    })
  }

  const handleBack = () => {
    // Xóa HTML của form trước đó khỏi listHtmlData
    setListHtmlData((prev) => prev.slice(0, -1))
    // Quay lại form trước
    setCurrentFormIndex((prev) => prev - 1)
  }

  const handleNext = async () => {
    const errors = validateCurrentForm()
    if (Object.keys(errors).length > 0) {
      setFormErrors((prev) => ({
        ...prev,
        [currentFormIndex]: errors
      }))
      return
    }
    const currentForm = consentForms[currentFormIndex]
    if (!currentForm?.id) return
    const formElement = document.querySelector(`#consent-form-${currentForm.id}`)
    if (!formElement) return
    const canvas = await html2canvas(formElement as HTMLElement)
    const imageData = canvas.toDataURL('image/png')
    setListHtmlData((prev) => [...prev, imageData])
    setCurrentFormIndex((prev) => prev + 1)
  }

  const handleSubmit = async () => {
    const errors = validateCurrentForm()
    if (Object.keys(errors).length > 0) {
      setFormErrors((prev) => ({
        ...prev,
        [currentFormIndex]: errors
      }))
      return
    }
    const currentForm = consentForms[currentFormIndex]
    if (!currentForm?.id) return
    const formElement = document.querySelector(`#consent-form-${currentForm.id}`)
    if (!formElement) return
    const canvas = await html2canvas(formElement as HTMLElement)
    const imageData = canvas.toDataURL('image/png')
    const allHtmlData = [...listHtmlData, imageData]
    const personalFields = Object.entries(values).map(([key, value], idx) => ({
      id: uuidv4(),
      consent_form_id: currentForm?.id || '',
      question: personalFieldLabels[key] || key,
      question_type: 'text',
      options: [],
      status: 'active',
      created_by_admin_id: null,
      created_at: '',
      updated_at: '',
      deleted_at: null,
      company_id: '',
      position: idx + 1,
      note: null,
      value: value
    }))
    const consentFormArray = consentForms.map((form, idx) => {
      const newPersonalFields = personalFields.map((field, pfIdx) => ({
        ...field,
        id: uuidv4(),
        consent_form_id: form.id || '',
        position: pfIdx + 1
      }))
      const newQuizQuestions = [...newPersonalFields, ...(form.quiz_questions || [])]
      const newData: FormDataType = { ...(formData[idx] || {}) }
      newPersonalFields.forEach((field) => {
        newData[field.id] = field.value
      })

      // Xử lý file data để có thể serialize - sử dụng formDataWithPreviews để lấy previewUrl
      const serializableData: any = { ...newData }
      const previewData = formDataWithPreviews[idx] || {}

      Object.keys(serializableData).forEach((key) => {
        const value = serializableData[key]
        const previewValue = previewData[key]

        if (Array.isArray(value) && value.length > 0 && value[0] instanceof File) {
          // Nếu có preview data, sử dụng nó (có previewUrl)
          if (Array.isArray(previewValue) && previewValue.length > 0) {
            serializableData[key] = previewValue.map((item: any) => ({
              name: item.file?.name || 'Unknown file',
              type: item.file?.type || '',
              size: item.file?.size || 0,
              lastModified: item.file?.lastModified || 0,
              previewUrl: item.previewUrl || null,
              isImage: item.isImage || false,
              isFile: true
            }))
          } else {
            // Fallback: chuyển File objects thành serializable objects
            serializableData[key] = value.map((file: File) => ({
              name: file.name,
              type: file.type,
              size: file.size,
              lastModified: file.lastModified,
              previewUrl: null,
              isImage: file.type.startsWith('image/'),
              isFile: true
            }))
          }
        }
      })

      return {
        form: { ...form, quiz_questions: newQuizQuestions },
        data: serializableData
      }
    })
    localStorage.setItem('consentFormResults', JSON.stringify(consentFormArray))
    setIndexLayout(2)
  }

  const handleRenderLayout = () => {
    switch (indexLayout) {
      case 0:
        return (
          <ConsentInformation
            informationData={values}
            handleSubmitInformation={handleSubmitInformation}
            handleGetInformationData={handleChangeInformation}
            informationErrors={informationErrors}
            informationTouched={informationTouched}
            handleBlurInformation={handleBlurInformation}
          />
        )
      case 1:
        return (
          <Box sx={{ py: 13, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <Box
              id={`consent-form-${currentForm.id}`}
              sx={{
                width: '80%',
                margin: '0 auto',
                bgcolor: 'white',
                borderRadius: '12px',
                boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.1)',
                overflow: 'hidden'
              }}
            >
              <Box sx={{ width: '100%', paddingRight: '28px', pt: 4, paddingLeft: '32px' }}>
                <Typography variant='h4' gutterBottom style={{ fontWeight: '600', fontSize: '30px', color: '#F36F40' }}>
                  {get(currentForm, 'name', '')}
                </Typography>
                <Typography
                  gutterBottom
                  style={{
                    fontWeight: 'normal',
                    fontSize: '16px',
                    lineHeight: '24px',
                    color: '#000'
                  }}
                >
                  <div
                    dangerouslySetInnerHTML={{
                      __html: get(currentForm, 'description', '')
                    }}
                  />
                </Typography>
              </Box>

              <Box sx={{ width: '100%', mx: 'auto', p: 4 }}>
                {get(currentForm, 'quiz_questions', []).map((field, index) => {
                  return (
                    <FieldRendererMUI
                      key={field.id}
                      field={{ ...field, position: index + 1 }}
                      value={formData[currentFormIndex]?.[field.id]}
                      onChange={handleChange}
                      error={formErrors[currentFormIndex]?.[field.id]}
                      // Truyền thêm preview data cho FileField
                      previewData={formDataWithPreviews[currentFormIndex]?.[field.id]}
                    />
                  )
                })}

                <Box sx={{ mt: 4, display: 'flex', justifyContent: 'center', gap: 2, flexDirection: 'column' }}>
                  {isLastForm && (
                    <Box>
                      {/* Terms & Conditions */}
                      <FormControlLabel
                        control={
                          <Checkbox
                            name='agreeTerms'
                            checked={agreeTerms}
                            onChange={(_, checked) => setAgreeTerms(checked)}
                          />
                        }
                        label={
                          <Typography sx={{ color: 'gray' }}>
                            I agree to {nameBrand}{' '}
                            <Link
                              to='/terms-of-service'
                              target='_blank'
                              style={{
                                textDecoration: 'none'
                              }}
                            >
                              <Typography component='span' sx={{ color: theme.palette.primary.main }}>
                                Terms of Service
                              </Typography>
                            </Link>{' '}
                            and{' '}
                            <Link
                              to='/privacy-policy'
                              target='_blank'
                              style={{
                                textDecoration: 'none'
                              }}
                            >
                              <Typography component='span' sx={{ color: theme.palette.primary.main }}>
                                Privacy Policy
                              </Typography>
                            </Link>
                          </Typography>
                        }
                        sx={{ mt: 3, mb: 1 }}
                      />
                    </Box>
                  )}
                  <Box display={'flex'} gap={2} justifyContent={'space-between'}>
                    {!isFirstForm && (
                      <Button
                        variant='outlined'
                        size='large'
                        onClick={handleBack}
                        startIcon={<ChevronLeft size={18} />}
                        sx={{
                          color: '#F36F40',
                          borderColor: '#F36F40',
                          '&:hover': {
                            borderColor: '#F36F40',
                            bgcolor: '#F36F40'
                          },
                          height: '48px',
                          px: 4,
                          borderRadius: '24px',
                          textTransform: 'none',
                          fontSize: '16px'
                        }}
                      >
                        Back
                      </Button>
                    )}

                    {!isLastForm ? (
                      <Button
                        variant='contained'
                        size='large'
                        onClick={handleNext}
                        endIcon={<ChevronRight size={18} />}
                        sx={{
                          bgcolor: '#F36F40',
                          '&:hover': {
                            bgcolor: '#F36F40'
                          },
                          height: '48px',
                          px: 4,
                          borderRadius: '24px',
                          textTransform: 'none',
                          fontSize: '16px'
                        }}
                      >
                        Next Form
                      </Button>
                    ) : (
                      <Box display={'flex'} flexDirection={'column'} gap={2}>
                        <Button
                          variant='contained'
                          size='large'
                          onClick={handleSubmit}
                          // startIcon={<SendIcon />}
                          sx={{
                            bgcolor: '#F36F40',
                            '&:hover': {
                              bgcolor: '#F36F40'
                            },
                            height: '48px',
                            px: 4,
                            borderRadius: '24px',
                            textTransform: 'none',
                            fontSize: '16px'
                          }}
                          disabled={!agreeTerms}
                        >
                          Preview
                        </Button>
                      </Box>
                    )}
                  </Box>
                </Box>
              </Box>
            </Box>
          </Box>
        )
      case 2:
        return <ResultConsentForm getBookingDetail={getBookingDetail} handleEditFormInReview={handleEditFormInReview} />
    }
  }

  useEffect(() => {
    getConsentForms()
  }, [])

  const currentForm = consentForms[currentFormIndex]
  const isLastForm = currentFormIndex === consentForms.length - 1
  const isFirstForm = currentFormIndex === 0

  if (!currentForm) return null

  if (isAlreadySubmit.length === 0) {
    return handleRenderLayout()
  }

  if (isAlreadySubmit.length > 0) {
    return (
      <Box sx={{ py: 13, display: 'flex', flexDirection: 'column', alignItems: 'center', px: 5 }}>
        <Box>
          <Typography variant='h4' gutterBottom style={{ fontWeight: '600', fontSize: '30px', color: '#916957' }}>
            Consent Form Result
          </Typography>
        </Box>
        <Box gridTemplateColumns={'repeat(2, 1fr)'}>
          {isAlreadySubmit?.map((item, index) => {
            return (
              <Box>
                <img
                  src={item}
                  key={index}
                  style={{
                    width: '100%',
                    height: '100%',
                    border: '1px solid #000',
                    borderRadius: '12px'
                  }}
                />
              </Box>
            )
          })}
        </Box>
        <Box>
          <Button
            variant='contained'
            size='large'
            onClick={async () => {
              for (let idx = 0; idx < isAlreadySubmit.length; idx++) {
                const url = isAlreadySubmit[idx]
                try {
                  const response = await fetch(url, { mode: 'cors' })
                  if (!response.ok) throw new Error('Network response was not ok')
                  const blob = await response.blob()
                  const reader = new FileReader()
                  reader.onload = () => {
                    const link = document.createElement('a')
                    link.href = reader.result?.toString() || ''
                    link.download = `image_${idx + 1}.jpg` // hoặc lấy tên file từ url
                    document.body.appendChild(link)
                    link.click()
                    document.body.removeChild(link)
                  }
                  reader.readAsDataURL(blob)
                } catch (error) {
                  console.log(error)
                }
              }
            }}
          >
            Download
          </Button>
        </Box>
      </Box>
    )
  }
}
