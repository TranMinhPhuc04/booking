import React, { useState, useEffect } from 'react'
import { Box, FormControl, Typography, Button, ImageList, ImageListItem } from '@mui/material'
import type { IConsentForm, FileWithPreview } from '../../types/consents-form'
import CloudUploadIcon from '@mui/icons-material/CloudUpload'
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'

interface Props {
  field: IConsentForm
  value: File[] | undefined
  onChange: (id: string, value: File[]) => void
  error?: string
  previewData?: FileWithPreview[]
}

export const FileFieldRenderer: React.FC<Props> = ({ field, value, onChange, error, previewData }) => {
  const { id, question, position } = field
  const [filesWithPreview, setFilesWithPreview] = useState<FileWithPreview[]>([])
  console.log('filesWithPreview', filesWithPreview)

  // Sử dụng previewData nếu có, nếu không thì tạo mới
  useEffect(() => {
    if (previewData && Array.isArray(previewData)) {
      // Sử dụng previewData đã có
      setFilesWithPreview(previewData)
    } else {
      // Đảm bảo value là một array trước khi gọi map
      const filesArray = Array.isArray(value) ? value : []

      // Tạo preview URLs cho files mới
      const newFilesWithPreview: FileWithPreview[] = filesArray.map((file) => {
        const isImage = file.type.startsWith('image/')
        const previewUrl = isImage ? URL.createObjectURL(file) : undefined

        return {
          file,
          previewUrl,
          isImage
        }
      })

      setFilesWithPreview(newFilesWithPreview)

      // Cleanup function để giải phóng URLs khi component unmount hoặc files thay đổi
      return () => {
        newFilesWithPreview?.forEach((item) => {
          if (item.previewUrl) {
            URL.revokeObjectURL(item.previewUrl)
          }
        })
      }
    }
  }, [value, previewData])

  const handleDelete = (indexToDelete: number) => {
    // Revoke URL trước khi xóa
    if (filesWithPreview[indexToDelete]?.previewUrl) {
      URL.revokeObjectURL(filesWithPreview[indexToDelete].previewUrl!)
    }

    // Đảm bảo value là array trước khi filter
    const filesArray = Array.isArray(value) ? value : []
    const newFiles = filesArray.filter((_, index) => index !== indexToDelete)
    onChange(id, newFiles)
  }

  // const isImageFile = (file: File) => file.type.startsWith('image/')

  return (
    <Box sx={{ marginBottom: '34px' }}>
      <Typography
        variant='h6'
        gutterBottom
        sx={{ color: '#000', fontSize: '20px', fontWeight: '600', lineHeight: '24px', textTransform: 'capitalize' }}
      >
        {position}. {question}
      </Typography>
      <FormControl fullWidth margin='normal'>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}
        >
          <Button
            variant='outlined'
            component='label'
            startIcon={<CloudUploadIcon />}
            sx={{
              height: '48px',
              color: 'rgb(153, 114, 97)',
              borderColor: '#F36F40',
              borderStyle: 'dashed',
              borderWidth: '2px',
              borderRadius: '8px',
              bgcolor: '#fff',
              transition: 'all 0.2s ease-in-out',
              '&:hover': {
                borderColor: '#F36F40',
                bgcolor: '#fff',
                transform: 'translateY(-1px)'
              }
            }}
          >
            Choose Files to Upload
            <input
              type='file'
              multiple
              accept='image/*,.pdf,.doc,.docx,.txt'
              hidden
              onChange={(e) => onChange(id, Array.from(e.target.files || []))}
            />
          </Button>

          {filesWithPreview?.length > 0 && (
            <Box
              sx={{
                mt: 1,
                p: 2,
                borderRadius: '8px',
                bgcolor: 'rgba(153, 114, 97, 0.04)'
              }}
            >
              <Typography
                variant='body2'
                color='rgb(153, 114, 97)'
                sx={{
                  mb: 2,
                  fontWeight: 500
                }}
              >
                Selected files ({filesWithPreview.length}):
              </Typography>

              {/* Hiển thị hình ảnh */}
              {filesWithPreview.some((item) => item.isImage) && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant='body2' color='rgb(153, 114, 97)' sx={{ mb: 1, fontWeight: 500 }}>
                    Images:
                  </Typography>
                  <ImageList sx={{ width: '100%', height: 'auto' }} cols={3} rowHeight={120}>
                    {filesWithPreview
                      .filter((item) => item.isImage)
                      .map((item, index) => (
                        <ImageListItem
                          key={`${item.file.name}-${index}`}
                          sx={{
                            position: 'relative',
                            borderRadius: '8px',
                            overflow: 'hidden',
                            border: '2px solid rgba(153, 114, 97, 0.2)'
                          }}
                        >
                          <img
                            src={item.previewUrl}
                            alt={item.file.name}
                            loading='lazy'
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover'
                            }}
                          />
                          <Button
                            size='small'
                            onClick={() => {
                              const filesArray = Array.isArray(value) ? value : []
                              handleDelete(filesArray.findIndex((f) => f === item.file))
                            }}
                            sx={{
                              position: 'absolute',
                              top: 4,
                              right: 4,
                              minWidth: 'unset',
                              p: 0.5,
                              color: 'white',
                              bgcolor: 'rgba(0, 0, 0, 0.6)',
                              '&:hover': {
                                bgcolor: 'rgba(0, 0, 0, 0.8)'
                              }
                            }}
                          >
                            <DeleteOutlineIcon fontSize='small' />
                          </Button>
                        </ImageListItem>
                      ))}
                  </ImageList>
                </Box>
              )}

              {/* Hiển thị các file khác */}
              {filesWithPreview.some((item) => !item.isImage) && (
                <Box>
                  <Typography variant='body2' color='rgb(153, 114, 97)' sx={{ mb: 1, fontWeight: 500 }}>
                    Other files:
                  </Typography>
                  {filesWithPreview
                    .filter((item) => !item.isImage)
                    .map((item, index) => (
                      <Box
                        key={`${item.file.name}-${index}`}
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          p: 1.5,
                          mb: 1,
                          borderRadius: '6px',
                          bgcolor: 'white',
                          border: '1px solid rgba(153, 114, 97, 0.2)',
                          transition: 'all 0.2s ease-in-out',
                          '&:hover': {
                            bgcolor: 'rgba(153, 114, 97, 0.08)',
                            transform: 'translateX(4px)'
                          }
                        }}
                      >
                        <InsertDriveFileIcon sx={{ color: 'rgb(153, 114, 97)' }} />
                        <Typography
                          variant='body2'
                          color='rgb(153, 114, 97)'
                          sx={{
                            flex: 1,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {item.file.name}
                        </Typography>
                        <Button
                          size='small'
                          onClick={() => {
                            const filesArray = Array.isArray(value) ? value : []
                            handleDelete(filesArray.findIndex((f) => f === item.file))
                          }}
                          sx={{
                            minWidth: 'unset',
                            p: 0.5,
                            color: 'rgb(153, 114, 97)',
                            '&:hover': {
                              bgcolor: 'rgba(153, 114, 97, 0.12)'
                            }
                          }}
                        >
                          <DeleteOutlineIcon fontSize='small' />
                        </Button>
                      </Box>
                    ))}
                </Box>
              )}
            </Box>
          )}

          {error && (
            <Typography color='error' variant='caption'>
              {error}
            </Typography>
          )}
        </Box>
      </FormControl>
    </Box>
  )
}
