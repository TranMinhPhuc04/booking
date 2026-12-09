import React, { useEffect, useState, useRef } from 'react'
import { Box, Typography, Chip, Paper, Button } from '@mui/material'
import type { IConsentForm } from '../../types/consents-form'
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile'
import { useParams } from 'react-router-dom'
import html2canvas from 'html2canvas'
import { bookingServices } from '../../services'
// import TermsOfService from '../TermsOfService/TermsOfService'
// import PrivacyPolicy from '../PrivacyPolicy/PrivacyPolicy'

interface ConsentFormData {
  id?: string
  name?: string
  description?: string
  quiz_questions?: IConsentForm[]
}

type FormDataType = Record<string, string | string[] | File[]>

interface Props {
  consentForms?: ConsentFormData[]
  formData?: Record<number, FormDataType>
  handleEditFormInReview: () => void
  getBookingDetail: () => void
}

// Component hiển thị kết quả cho từng loại field
const ResultFieldRenderer: React.FC<{
  field: IConsentForm
  value: string | string[] | File[]
  fileUrlsRef: React.MutableRefObject<Set<string>>
}> = ({ field, value, fileUrlsRef }) => {
  const { question, question_type, position } = field

  const renderValue = () => {
    if (!value || (Array.isArray(value) && value.length === 0)) {
      return (
        <Typography variant='body2' color='text.secondary' sx={{ fontStyle: 'italic' }}>
          No data
        </Typography>
      )
    }

    switch (question_type) {
      case 'text':
      case 'textarea':
      case 'date':
        return (
          <Typography variant='body1' sx={{ color: '#916957', fontWeight: 500 }}>
            {value as string}
          </Typography>
        )

      case 'radio':
        return (
          <Chip
            label={value as string}
            sx={{
              bgcolor: 'rgba(153, 114, 97, 0.1)',
              color: '#916957',
              fontWeight: 500,
              border: '1px solid rgba(153, 114, 97, 0.3)'
            }}
          />
        )

      case 'checkbox':
        return (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {(value as string[]).map((option, index) => (
              <Chip
                key={index}
                label={option}
                sx={{
                  bgcolor: 'rgba(153, 114, 97, 0.1)',
                  color: '#916957',
                  fontWeight: 500,
                  border: '1px solid rgba(153, 114, 97, 0.3)'
                }}
              />
            ))}
          </Box>
        )

      case 'file':
        return (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {(value as any[]).map((file, index) => {
              console.log('file', file)
              // Kiểm tra xem file có phải là File object thực sự không
              const isRealFile = file instanceof File
              // Nếu không phải File object, có thể là serialized object từ localStorage
              const fileName = isRealFile ? file.name : file?.name || `File ${index + 1}`
              const fileType = isRealFile ? file.type : file?.type || ''
              const fileSize = isRealFile ? file.size : file?.size || 0
              const previewUrl = isRealFile ? null : file?.previewUrl || null
              const isImage = isRealFile ? file.type.startsWith('image/') : file?.isImage || false

              // Tạo URL cho preview
              let fileUrl: string | null = null
              if (isRealFile) {
                try {
                  fileUrl = URL.createObjectURL(file)
                  // Lưu URL để cleanup sau này
                  if (fileUrl) {
                    fileUrlsRef.current.add(fileUrl)
                  }
                } catch (error) {
                  console.error('Error creating object URL:', error)
                }
              } else if (previewUrl) {
                // Sử dụng previewUrl từ localStorage
                fileUrl = previewUrl
                fileUrlsRef.current.add(previewUrl)
              }

              return (
                <Box
                  key={index}
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1,
                    p: 1.5,
                    borderRadius: '6px',
                    bgcolor: 'rgba(153, 114, 97, 0.04)',
                    border: '1px solid rgba(153, 114, 97, 0.2)'
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <InsertDriveFileIcon sx={{ color: '#916957' }} />
                    <Typography variant='body2' sx={{ color: '#916957', fontWeight: 500 }}>
                      {fileName}
                    </Typography>
                    {fileSize > 0 && (
                      <Typography variant='caption' sx={{ color: '#916957', opacity: 0.7 }}>
                        ({(fileSize / 1024 / 1024).toFixed(2)} MB)
                      </Typography>
                    )}
                  </Box>

                  {/* Hiển thị hình ảnh nếu là file hình và có URL */}
                  {fileType.startsWith('image/') && fileUrl && (
                    <Box sx={{ mt: 1 }}>
                      <img
                        src={fileUrl}
                        alt={fileName}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '200px',
                          borderRadius: '4px',
                          objectFit: 'contain'
                        }}
                      />
                    </Box>
                  )}

                  {/* Hiển thị link download cho file không phải hình và có URL */}
                  {!fileType.startsWith('image/') && fileUrl && (
                    <Box sx={{ mt: 1 }}>
                      <a
                        href={fileUrl}
                        download={fileName}
                        style={{
                          color: '#916957',
                          textDecoration: 'none',
                          fontSize: '14px',
                          fontWeight: 500
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.textDecoration = 'underline'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.textDecoration = 'none'
                        }}
                      >
                        Download file
                      </a>
                    </Box>
                  )}

                  {/* Hiển thị thông báo nếu không thể tạo URL */}
                  {/* hiển thị thông báo bằng tiếng anh */}
                  {!fileUrl && (
                    <Typography variant='body2' sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
                      File is already saved but cannot be displayed directly
                    </Typography>
                  )}
                </Box>
              )
            })}
          </Box>
        )

      default:
        return (
          <Typography variant='body2' color='text.secondary'>
            {String(value)}
          </Typography>
        )
    }
  }

  return (
    <Box sx={{ mb: 3, p: 2, borderRadius: '8px', bgcolor: 'rgba(153, 114, 97, 0.02)' }}>
      <Typography variant='h6' gutterBottom sx={{ fontWeight: '600', fontSize: '16px', color: '#916957' }}>
        {position}. {question}
      </Typography>
      {renderValue()}
    </Box>
  )
}

const ResultConsentForm: React.FC<Props> = ({ getBookingDetail, handleEditFormInReview }) => {
  const { bookingId } = useParams()
  const [consentFormArray, setConsentFormArray] = useState<
    {
      form: ConsentFormData
      data: FormDataType
    }[]
  >([])
  // const [imageDataArray, setImageDataArray] = useState<string[]>([])
  const fileUrlsRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    // Lấy dữ liệu từ localStorage
    const storedData = localStorage.getItem('consentFormResults')
    if (storedData) {
      try {
        const parsedData = JSON.parse(storedData)
        if (Array.isArray(parsedData)) {
          setConsentFormArray(parsedData)
        }
      } catch (error) {
        console.error('Error parsing localStorage data:', error)
      }
    }

    // Cleanup function để revoke object URLs khi component unmount
    return () => {
      fileUrlsRef.current.forEach((url) => {
        URL.revokeObjectURL(url)
      })
      fileUrlsRef.current.clear()
    }
  }, [])

  const handleClearData = async () => {
    // Tạo imageData cho từng consentForm riêng biệt
    const imageDataArr: string[] = []
    for (let i = 0; i < consentFormArray.length; i++) {
      const formId = consentFormArray[i].form.id
      const formElement = document.querySelector(`#consent-form-result-form-${formId}`)
      if (formElement) {
        const canvas = await html2canvas(formElement as HTMLElement)
        const imageData = canvas.toDataURL('image/png')
        imageDataArr.push(imageData)
      }
    }
    // Chụp giao diện TermsOfService
    // const termsDiv = document.getElementById('terms-of-service-capture')
    // if (termsDiv) {
    //   const canvas = await html2canvas(termsDiv as HTMLElement)
    //   const imageData = canvas.toDataURL('image/png')
    //   imageDataArr.push(imageData)
    // }
    // // Chụp giao diện PrivacyPolicy
    // const privacyDiv = document.getElementById('privacy-policy-capture')
    // if (privacyDiv) {
    //   const canvas = await html2canvas(privacyDiv as HTMLElement)
    //   const imageData = canvas.toDataURL('image/png')
    //   imageDataArr.push(imageData)
    // }
    // setImageDataArray(imageDataArr)
    try {
      // Gửi tất cả imageData đã lưu
      const response = await bookingServices.submitConsentForm(
        {
          consentformlink: imageDataArr
        },
        bookingId || ''
      )
      handleEditFormInReview()
      getBookingDetail()
      localStorage.removeItem('consentFormResults')
      if (response) {
        // Có thể chuyển trang hoặc thông báo thành công ở đây
      }
    } catch (error) {
      console.error('Error submitting forms:', error)
      // TODO: Thêm thông báo lỗi
    }
  }

  return (
    <Box id='consent-form-result' sx={{ py: 13, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <Typography variant='h3' sx={{ mb: 4, fontWeight: '600', color: '#916957', textAlign: 'center' }}>
        Consent Form
      </Typography>

      {consentFormArray.map((item) => (
        <Paper
          key={item.form.id}
          id={`consent-form-result-form-${item.form.id}`}
          elevation={3}
          sx={{
            width: '80%',
            mb: 4,
            bgcolor: 'white',
            borderRadius: '12px',
            overflow: 'hidden',
            boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.1)'
          }}
        >
          {/* Header của form */}
          <Box sx={{ p: 4, borderBottom: '1px solid rgba(153, 114, 97, 0.1)' }}>
            <Typography variant='h4' sx={{ fontWeight: '600', fontSize: '24px', color: '#916957', mb: 2 }}>
              {item.form.name}
            </Typography>
            {item.form.description && <div dangerouslySetInnerHTML={{ __html: item.form.description }} />}
          </Box>

          {/* Nội dung các field */}
          <Box sx={{ p: 4 }}>
            {item.form.quiz_questions?.map((field) => (
              <ResultFieldRenderer
                key={field.id}
                field={field}
                value={item.data?.[field.id] || ''}
                fileUrlsRef={fileUrlsRef}
              />
            ))}
            {/* Hiển thị preview hình ảnh base64 nếu đã tạo
            {imageDataArray[formIndex] && (
              <Box sx={{ mt: 2, textAlign: 'center' }}>
                <Typography variant='body2' sx={{ color: '#916957', mb: 1 }}>
                  Ảnh preview (dùng để gửi backend):
                </Typography>
                <img
                  src={imageDataArray[formIndex]}
                  alt={`consent-form-preview-${formIndex}`}
                  style={{ maxWidth: '100%', maxHeight: 300, borderRadius: 8, border: '1px solid #eee' }}
                />
              </Box>
            )} */}
          </Box>
        </Paper>
      ))}

      {/* Render 2 trang điều khoản vào DOM ẩn để chụp hình */}
      {/* <Box sx={{ display: 'none' }}>
        <div id='terms-of-service-capture'>
          <TermsOfService />
        </div>
        <div id='privacy-policy-capture'>
          <PrivacyPolicy />
        </div>
      </Box> */}

      {/* Hiển thị preview 2 ảnh điều khoản nếu đã tạo */}
      {/* {imageDataArray.length > consentFormArray.length && (
        <Box
          sx={{
            width: '80%',
            mb: 4,
            bgcolor: 'white',
            borderRadius: '12px',
            overflow: 'hidden',
            boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.1)'
          }}
        >
          <Box sx={{ p: 4 }}>
            <Typography variant='h5' sx={{ color: '#916957', mb: 2 }}>
              Ảnh preview Terms of Service
            </Typography>
            <img
              src={imageDataArray[consentFormArray.length]}
              alt='terms-preview'
              style={{ maxWidth: '100%', maxHeight: 300, borderRadius: 8, border: '1px solid #eee' }}
            />
            <Typography variant='h5' sx={{ color: '#916957', mt: 4, mb: 2 }}>
              Ảnh preview Privacy Policy
            </Typography>
            <img
              src={imageDataArray[consentFormArray.length + 1]}
              alt='privacy-preview'
              style={{ maxWidth: '100%', maxHeight: 300, borderRadius: 8, border: '1px solid #eee' }}
            />
          </Box>
        </Box>
      )} */}

      {consentFormArray.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Typography variant='h6' color='text.secondary'>
            No consent form data to display
          </Typography>
        </Box>
      )}

      {/* Nút quay về trang chủ */}
      <Box sx={{ mt: 4, display: 'flex', gap: 2, width: '80%', justifyContent: 'space-between' }}>
        <Button
          variant='outlined'
          size='large'
          onClick={handleEditFormInReview}
          // startIcon={<HomeIcon />}
          sx={{
            color: '#F36F40',
            borderColor: '#F36F40',
            '&:hover': {
              borderColor: '#F36F40',
              bgcolor: '#F36F40',
              color: '#fff'
            },
            height: '48px',
            px: 4,
            borderRadius: '24px',
            textTransform: 'none',
            fontSize: '16px'
          }}
        >
          Edit Form
        </Button>
        <Button
          variant='contained'
          size='large'
          onClick={handleClearData}
          sx={{
            bgcolor: '#F36F40',
            '&:hover': {
              bgcolor: '#F36F40',
              color: '#fff'
            },
            height: '48px',
            px: 4,
            borderRadius: '24px',
            textTransform: 'none',
            fontSize: '16px'
          }}
        >
          Submit
        </Button>
      </Box>
    </Box>
  )
}

export default ResultConsentForm
