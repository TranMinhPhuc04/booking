import {
  Box,
  Button,
  Modal,
  TextField,
  Typography,
  FormControl,
  FormControlLabel,
  Radio,
  RadioGroup,
  Checkbox,
  FormGroup,
  Card,
  CardContent,
  Divider,
  Chip
} from '@mui/material'
import React, { useState } from 'react'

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

const ConsentFormPreview = ({
  open,
  handleClose,
  consentForm,
  questions = []
}) => {
  const [formData, setFormData] = useState({});

  const handleInputChange = (questionId, value) => {
    setFormData(prev => ({
      ...prev,
      [questionId]: value
    }));
  };

  const renderQuestion = (question, index) => {
    const questionId = question.id || index;

    switch (question.question_type) {
      case 'text':
        return (
          <TextField
            fullWidth
            label={question.question}
            value={formData[questionId] || ''}
            onChange={(e) => handleInputChange(questionId, e.target.value)}
            sx={{ mb: 2 }}
          />
        );

      case 'textarea':
        return (
          <TextField
            fullWidth
            multiline
            rows={4}
            label={question.question}
            value={formData[questionId] || ''}
            onChange={(e) => handleInputChange(questionId, e.target.value)}
            sx={{ mb: 2 }}
          />
        );

      case 'date':
        return (
          <TextField
            fullWidth
            type="date"
            label={question.question}
            value={formData[questionId] || ''}
            onChange={(e) => handleInputChange(questionId, e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ mb: 2 }}
          />
        );

      case 'file':
        return (
          <Box sx={{ mb: 2 }}>
            <Typography variant="body2" sx={{ mb: 1 }}>
              {question.question}
            </Typography>
            <Button variant="outlined" component="label">
              Choose File
              <input
                type="file"
                hidden
                onChange={(e) => handleInputChange(questionId, e.target.files[0])}
              />
            </Button>
          </Box>
        );

      case 'radio':
        return (
          <FormControl component="fieldset" sx={{ mb: 2, width: '100%' }}>
            <Typography variant="body2" sx={{ mb: 1 }}>
              {question.question}
            </Typography>
            <RadioGroup
              value={formData[questionId] || ''}
              onChange={(e) => handleInputChange(questionId, e.target.value)}
            >
              {question.options?.map((option, optIndex) => (
                <FormControlLabel
                  key={`${questionId}-option-${optIndex}-${option}`}
                  value={option}
                  control={<Radio />}
                  label={option}
                />
              ))}
            </RadioGroup>
          </FormControl>
        );

      case 'checkbox':
        return (
          <FormControl component="fieldset" sx={{ mb: 2, width: '100%' }}>
            <Typography variant="body2" sx={{ mb: 1 }}>
              {question.question}
            </Typography>
            <FormGroup>
              {question.options?.map((option, optIndex) => (
                <FormControlLabel
                  key={`${questionId}-option-${optIndex}-${option}`}
                  control={
                    <Checkbox
                      checked={formData[questionId]?.includes(option) || false}
                      onChange={(e) => {
                        const currentValues = formData[questionId] || [];
                        const newValues = e.target.checked
                          ? [...currentValues, option]
                          : currentValues.filter(val => val !== option);
                        handleInputChange(questionId, newValues);
                      }}
                    />
                  }
                  label={option}
                />
              ))}
            </FormGroup>
          </FormControl>
        );

      default:
        return (
          <TextField
            fullWidth
            label={question.question}
            value={formData[questionId] || ''}
            onChange={(e) => handleInputChange(questionId, e.target.value)}
            sx={{ mb: 2 }}
          />
        );
    }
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
          <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 1 }}>
            {consentForm?.name || 'Consent Form Preview'}
          </Typography>
          {consentForm?.description && (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {consentForm.description}
            </Typography>
          )}
          <Divider sx={{ my: 2 }}>
            <Chip label={`${questions.length} Questions`} />
          </Divider>
        </Box>

        <Box component="form">
          {questions.map((question, index) => (
            <Card key={question.id || index} sx={{ mb: 2 }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mr: 1 }}>
                    Q{index + 1}:
                  </Typography>
                  <Chip
                    label={question.question_type}
                    size="small"
                    variant="outlined"
                  />
                </Box>
                {renderQuestion(question, index)}
              </CardContent>
            </Card>
          ))}

          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end', mt: 3 }}>
            <Button variant="outlined" onClick={handleClose}>
              Close
            </Button>
            <Button variant="contained" color="primary">
              Submit Form
            </Button>
          </Box>
        </Box>
      </Box>
    </Modal>
  )
}

export default ConsentFormPreview 