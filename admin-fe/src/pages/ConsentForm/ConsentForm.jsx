import React, { useEffect, useState } from 'react'
import { useTitle } from '../../hooks'
import { ConsentFormServices } from '../../services/ConsentForm.services'
import {
  Button,
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  DialogContentText
} from '@mui/material'
import ModalAddConsentForm from '../../components/Modal/ModalAddConsentForm/ModalAddConsentForm'
import ModalAddQuestion from '../../components/Modal/ModalAddConsentForm/ModalAddQuestion'
import ConsentFormPreview from '../../components/Modal/ModalAddConsentForm/ConsentFormPreview'
import AddIcon from '@mui/icons-material/Add';
import VisibilityIcon from '@mui/icons-material/Visibility';
import DeleteIcon from '@mui/icons-material/Delete';
import { useTenant } from '../../context/TenantContext'

const ConsentForm = () => {
  useTitle('Consent Form')
  const [listConsentForm, setListConsentForm] = useState([])
  const [openModalAddConsentForm, setOpenModalAddConsentForm] = useState(false)
  const [openModalAddQuestion, setOpenModalAddQuestion] = useState(false)
  const [openModalPreview, setOpenModalPreview] = useState(false)
  const [selectedConsentFormId, setSelectedConsentFormId] = useState(null)
  const [selectedConsentForm, setSelectedConsentForm] = useState(null)
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false)
  const [consentFormToDelete, setConsentFormToDelete] = useState(null)

  const fetchListConsentForm = async () => {
    const response = await ConsentFormServices.getListConsentForm()
    setListConsentForm(response.data)
  }

  useEffect(() => {
    fetchListConsentForm()
  }, [])

  const handleAddQuestion = (consentFormId) => {
    setSelectedConsentFormId(consentFormId)
    setOpenModalAddQuestion(true)
  }

  const handlePreviewForm = (consentForm) => {
    setSelectedConsentForm(consentForm)
    setOpenModalPreview(true)
  }

  const handleQuestionAdded = () => {
    fetchListConsentForm() // Refresh the list
  }

  const handleDeleteClick = (consentForm) => {
    setConsentFormToDelete(consentForm)
    setOpenDeleteDialog(true)
  }

  const handleDeleteConfirm = async () => {
    try {
      await ConsentFormServices.deleteConsentForm(consentFormToDelete.id)
      setOpenDeleteDialog(false)
      setConsentFormToDelete(null)
      fetchListConsentForm() // Refresh the list after deletion
    } catch (error) {
      console.error('Error deleting consent form:', error)
      // Có thể thêm thông báo lỗi ở đây
    }
  }

  const handleDeleteCancel = () => {
    setOpenDeleteDialog(false)
    setConsentFormToDelete(null)
  }




  return (
    <div>
      <div className='mb-5'>
        <Button variant='contained' color='primary' onClick={() => setOpenModalAddConsentForm(true)}>
          Add Consent Form
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {listConsentForm.map((item) => (
          <Card key={item.id} sx={{ height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                <Typography variant="h6" component="div" sx={{ fontWeight: 'bold' }}>
                  {item.name}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <IconButton
                    size="small"
                    color="primary"
                    onClick={() => handlePreviewForm(item)}
                    title="Preview Form"
                  >
                    <VisibilityIcon />
                  </IconButton>
                  <IconButton
                    size="small"
                    color="primary"
                    onClick={() => handleAddQuestion(item.id)}
                    title="Add Question"
                  >
                    <AddIcon />
                  </IconButton>
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() => handleDeleteClick(item)}
                    title="Delete Form"
                  >
                    <DeleteIcon />
                  </IconButton>
                </Box>
              </Box>

              {item.description && (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  <div dangerouslySetInnerHTML={{
                    __html: item?.description
                  }} />
                </Typography>
              )}

              <Box sx={{ mb: 2 }}>
                <Typography variant="caption" color="text.secondary" display="block">
                  ID: {item.id}
                </Typography>
                {item.created_at && (
                  <Typography variant="caption" color="text.secondary" display="block">
                    Created: {new Date(item.created_at).toLocaleDateString()}
                  </Typography>
                )}
                {item.updated_at && (
                  <Typography variant="caption" color="text.secondary" display="block">
                    Updated: {new Date(item.updated_at).toLocaleDateString()}
                  </Typography>
                )}
                {item.company_id && (
                  <Typography variant="caption" color="text.secondary" display="block">
                    Company ID: {item.company_id}
                  </Typography>
                )}
              </Box>

              {/* {item.quiz_questions && item.quiz_questions.length > 0 ? (
                <Box>
                  <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>
                    Questions ({item.quiz_questions.length})
                  </Typography>
                  <List dense>
                    {item.quiz_questions.map((question, index) => (
                      <ListItem key={question.id || index} sx={{ px: 0, py: 0.5 }}>
                        <ListItemText
                          primary={
                            <Box>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                                <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                                  {question.position || index + 1}. {question.question}
                                </Typography>
                                <Chip
                                  label={question.status}
                                  size="small"
                                  color={question.status === 'active' ? 'success' : 'default'}
                                  sx={{ ml: 'auto' }}
                                />
                              </Box>
                              <Chip
                                label={getQuestionTypeLabel(question.question_type)}
                                size="small"
                                sx={{ mt: 0.5 }}
                              />
                              {question.options && question.options.length > 0 && (
                                <Box sx={{ mt: 0.5 }}>
                                  <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.5 }}>
                                    Options:
                                  </Typography>
                                  {question.options.map((option, optIndex) => (
                                    <Chip
                                      key={`${question.id}-option-${optIndex}`}
                                      label={option}
                                      size="small"
                                      variant="outlined"
                                      sx={{ mr: 0.5, mb: 0.5 }}
                                    />
                                  ))}
                                </Box>
                              )}
                              <Box sx={{ mt: 0.5 }}>
                                <Typography variant="caption" color="text.secondary" display="block">
                                  Question ID: {question.id}
                                </Typography>
                                {question.created_at && (
                                  <Typography variant="caption" color="text.secondary" display="block">
                                    Created: {new Date(question.created_at).toLocaleDateString()}
                                  </Typography>
                                )}
                              </Box>
                            </Box>
                          }
                        />
                      </ListItem>
                    ))}
                  </List>
                </Box>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No questions added yet
                </Typography>
              )} */}
            </CardContent>
          </Card>
        ))}
      </div>

      <ModalAddConsentForm
        open={openModalAddConsentForm}
        handleClose={() => setOpenModalAddConsentForm(false)}
        fetchListConsentForm={fetchListConsentForm}
      />

      <ModalAddQuestion
        open={openModalAddQuestion}
        handleClose={() => setOpenModalAddQuestion(false)}
        consentFormId={selectedConsentFormId}
        onQuestionAdded={handleQuestionAdded}
      />

      <ConsentFormPreview
        open={openModalPreview}
        handleClose={() => setOpenModalPreview(false)}
        consentForm={selectedConsentForm}
        questions={selectedConsentForm?.quiz_questions || []}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={openDeleteDialog}
        onClose={handleDeleteCancel}
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
      >
        <DialogTitle id="delete-dialog-title">
          Delete Consent Form
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-dialog-description">
            Are you sure you want to delete consent form "{consentFormToDelete?.name}" không?
            This action can't revert.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteCancel} color="primary">
            Cancel
          </Button>
          <Button onClick={handleDeleteConfirm} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  )
}

export default ConsentForm