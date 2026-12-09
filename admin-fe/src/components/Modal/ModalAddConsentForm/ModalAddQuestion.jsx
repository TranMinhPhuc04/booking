import {
  Box,
  Button,
  Modal,
  TextField,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Divider,
  Chip,
  Stack
} from '@mui/material'
import React, { useState } from 'react'
import { ConsentFormServices } from '../../../services/ConsentForm.services';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';

const style = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: 600,
  maxHeight: '90vh',
  bgcolor: 'background.paper',
  border: '2px solid #000',
  boxShadow: 24,
  p: 4,
  overflow: 'auto',
};

const questionTypes = [
  { value: 'text', label: 'Text Input' },
  { value: 'textarea', label: 'Text Area' },
  { value: 'date', label: 'Date Picker' },
  { value: 'file', label: 'File Upload' },
  { value: 'radio', label: 'Radio Button' },
  { value: 'checkbox', label: 'Checkbox' },
];

const ModalAddQuestion = ({
  open,
  handleClose,
  consentFormId,
  onQuestionAdded
}) => {
  const [questions, setQuestions] = useState([]);
  const [newQuestion, setNewQuestion] = useState({
    question: '',
    question_type: 'text',
    options: [],
    status: 'active'
  });
  const [newOption, setNewOption] = useState('');

  const handleAddQuestion = () => {
    if (!newQuestion.question.trim()) return;

    const questionToAdd = {
      ...newQuestion,
      id: Date.now() + Math.random(), // Temporary ID for UI
      position: questions.length, // Thêm index theo thứ tự
      options: newQuestion.question_type === 'radio' || newQuestion.question_type === 'checkbox'
        ? newQuestion.options
        : null
    };

    setQuestions([...questions, questionToAdd]);
    setNewQuestion({
      question: '',
      question_type: 'text',
      options: [],
      status: 'active'
    });
  };

  const handleRemoveQuestion = (questionId) => {
    const updatedQuestions = questions.filter(q => q.id !== questionId);
    // Cập nhật lại index sau khi xóa
    const reindexedQuestions = updatedQuestions.map((q, index) => ({
      ...q,
      index
    }));
    setQuestions(reindexedQuestions);
  };

  const handleSubmitQuestions = async () => {
    if (questions.length === 0) return;

    try {
      const questionsData = questions.map(question => ({
        company_id: "1",
        consent_form_id: consentFormId.toString(),
        question: question.question,
        question_type: question.question_type,
        options: question.options,
        status: question.status,
        position: question.position,
        created_by_admin_id: null
      }));

      await ConsentFormServices.createConsentFormQuestion(questionsData);

      // Reset form
      setQuestions([]);
      setNewQuestion({
        question: '',
        question_type: 'text',
        options: [],
        status: 'active'
      });

      // Notify parent component
      if (onQuestionAdded) {
        onQuestionAdded();
      }

      handleClose();
    } catch (error) {
      console.log('Error adding questions:', error);
    }
  };

  const handleAddOption = () => {
    if (!newOption.trim()) return;
    setNewQuestion({
      ...newQuestion,
      options: [...newQuestion.options, newOption.trim()]
    });
    setNewOption('');
  };

  const handleRemoveOption = (optionIndex) => {
    setNewQuestion({
      ...newQuestion,
      options: newQuestion.options.filter((_, index) => index !== optionIndex)
    });
  };

  const handleQuestionTypeChange = (type) => {
    setNewQuestion({
      ...newQuestion,
      question_type: type,
      options: type === 'radio' || type === 'checkbox' ? newQuestion.options : []
    });
  };

  const needsOptions = newQuestion.question_type === 'radio' || newQuestion.question_type === 'checkbox';

  const handleDragEnd = (result) => {
    if (!result.destination) return;

    const items = Array.from(questions);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    // Cập nhật lại index sau khi kéo thả
    const updatedItems = items.map((item, index) => ({
      ...item,
      index
    }));

    setQuestions(updatedItems);
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      aria-labelledby="modal-modal-title"
      aria-describedby="modal-modal-description"
    >
      <Box sx={style}>
        <Box sx={{ mb: 3 }}>
          <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 2 }}>
            Add Question to Consent Form
          </Typography>
        </Box>

        <Box>
          <TextField
            fullWidth
            label="Question"
            value={newQuestion.question}
            onChange={(e) => setNewQuestion({ ...newQuestion, question: e.target.value })}
            sx={{ mb: 2 }}
          />

          <FormControl fullWidth sx={{ mb: 2 }}>
            <InputLabel>Question Type</InputLabel>
            <Select
              value={newQuestion.question_type}
              onChange={(e) => handleQuestionTypeChange(e.target.value)}
              label="Question Type"
            >
              {questionTypes.map((type) => (
                <MenuItem key={type.value} value={type.value}>
                  {type.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {needsOptions && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Options for {newQuestion.question_type === 'radio' ? 'Radio' : 'Checkbox'}
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
                <TextField
                  size="small"
                  placeholder="Add option"
                  value={newOption}
                  onChange={(e) => setNewOption(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddOption()}
                  sx={{ flex: 1 }}
                />
                <IconButton
                  onClick={handleAddOption}
                  color="primary"
                  disabled={!newOption.trim()}
                >
                  <AddIcon />
                </IconButton>
              </Box>

              {newQuestion.options.length > 0 && (
                <List dense>
                  {newQuestion.options.map((option, index) => (
                    <ListItem key={`option-${index}-${option}`} sx={{ py: 0 }}>
                      <ListItemText primary={option} />
                      <ListItemSecondaryAction>
                        <IconButton
                          edge="end"
                          onClick={() => handleRemoveOption(index)}
                          size="small"
                        >
                          <DeleteIcon />
                        </IconButton>
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))}
                </List>
              )}
            </Box>
          )}

          {/* Questions List */}
          {questions.length > 0 && (
            <Box sx={{ mb: 3, mt: 3 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Questions to Add ({questions.length})
              </Typography>
              <DragDropContext onDragEnd={handleDragEnd}>
                <Droppable droppableId="questions">
                  {(provided) => (
                    <List
                      {...provided.droppableProps}
                      ref={provided.innerRef}
                    >
                      {questions.map((question, index) => (
                        <Draggable key={question.id} draggableId={question.id} index={index}>
                          {(provided, snapshot) => (
                            <ListItem
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              sx={{
                                border: '1px solid #e0e0e0',
                                borderRadius: 1,
                                mb: 1,
                                flexDirection: 'column',
                                alignItems: 'flex-start',
                                backgroundColor: snapshot.isDragging ? '#f5f5f5' : 'white',
                                transform: snapshot.isDragging ? 'rotate(5deg)' : 'none',
                                transition: 'all 0.2s ease'
                              }}
                            >
                              <Box sx={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                  <Box {...provided.dragHandleProps}>
                                    <DragIndicatorIcon sx={{ color: '#666', cursor: 'grab' }} />
                                  </Box>
                                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                                    {question.index + 1}. {question.question}
                                  </Typography>
                                </Box>
                                <IconButton
                                  onClick={() => handleRemoveQuestion(question.id)}
                                  color="error"
                                  size="small"
                                >
                                  <DeleteIcon />
                                </IconButton>
                              </Box>

                              <Chip
                                label={questionTypes.find(t => t.value === question.question_type)?.label}
                                size="small"
                                sx={{ mt: 1 }}
                              />

                              {question.options && question.options.length > 0 && (
                                <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap' }}>
                                  {question.options.map((option, optIndex) => (
                                    <Chip
                                      key={`chip-${optIndex}-${option}`}
                                      label={option}
                                      size="small"
                                      variant="outlined"
                                    />
                                  ))}
                                </Stack>
                              )}
                            </ListItem>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </List>
                  )}
                </Droppable>
              </DragDropContext>
            </Box>
          )}

          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end', mt: 3 }}>
            <Button variant="outlined" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              variant="outlined"
              onClick={handleAddQuestion}
              disabled={!newQuestion.question.trim()}
              startIcon={<AddIcon />}
            >
              Add to List
            </Button>
            <Button
              variant="contained"
              onClick={handleSubmitQuestions}
              disabled={questions.length === 0}
            >
              Submit All Questions ({questions.length})
            </Button>
          </Box>
        </Box>
      </Box>
    </Modal>
  )
}

export default ModalAddQuestion 