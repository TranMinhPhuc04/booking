import {
  Box,
  Button,
  Modal,
  TextField,
  Typography,
  CircularProgress,
  FormControl,
  FormControlLabel,
  RadioGroup,
  Radio,
  Divider,
} from '@mui/material';
import { useFormik } from 'formik';
import React, { useEffect } from 'react';
import InstructionsServices from '../../../services/Instructions.services';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';
import { useNotification } from '../../../context/NotificationContext';
import { createSlug } from '../../../utils/slugUtils';
import './ModalEditInstructionsForm.css';

const style = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: '90%',
  maxWidth: 900,
  maxHeight: '90vh',
  bgcolor: 'background.paper',
  border: '2px solid #000',
  boxShadow: 24,
  p: 4,
  overflow: 'auto',
};

const ModalEditAfterCareForm = ({ open, handleClose, form, isViewMode = false, onFormSaved }) => {
  const { notification } = useNotification();

  const { values, handleChange, handleSubmit, setFieldValue, isSubmitting, resetForm } = useFormik({
    initialValues: {
      name: '',
      slug: '',
      description: '',
      company_id: '1',
      type: 'after_care',
    },
    onSubmit: async values => {
      try {
        // Prepare payload according to API format
        const payload = {
          name: values.name,
          description: values.description,
          slug: values.slug,
          type: values.type,
        };

        if (form && form.id) {
          await InstructionsServices.updateAfterCareForm(form.id, payload);
          notification({
            message: 'Form updated successfully',
            severity: 'success',
          });
        } else {
          // Create new form
          await InstructionsServices.createAfterCareForm(payload);
          notification({
            message: 'Form created successfully',
            severity: 'success',
          });
        }
        if (onFormSaved) {
          onFormSaved();
        }
        handleClose();
      } catch (error) {
        console.error('❌ Error saving form:', error);
        notification({
          message: form && form.id ? 'Error updating form' : 'Error creating form',
          severity: 'error',
        });
      }
    },
  });

  useEffect(() => {
    if (form && open) {
      setFieldValue('name', form.name || '');
      setFieldValue('slug', form.slug || createSlug(form.name || ''));
      setFieldValue('description', form.description || '');
      setFieldValue('company_id', form.company_id || '1');
      setFieldValue('type', form.type || 'after_care');
    } else if (!form && open) {
      // Reset form when creating new
      resetForm({
        values: {
          name: '',
          slug: '',
          description: '',
          company_id: '1',
          type: 'after_care',
        },
      });
    }
  }, [form, open, setFieldValue, resetForm]);

  // Auto-generate slug when form name changes
  const handleNameChange = e => {
    const newName = e.target.value;
    handleChange(e);
    // Auto-generate slug from form name (only when creating new, not editing)
    if (!form || !form.id) {
      const generatedSlug = createSlug(newName);
      setFieldValue('slug', generatedSlug);
    } else {
    }
  };

  const handleCloseModal = () => {
    resetForm({
      values: {
        name: '',
        slug: '',
        description: '',
        company_id: '1',
        type: 'after_care',
      },
    });
    handleClose();
  };

  return (
    <Modal
      open={open}
      onClose={isViewMode ? handleCloseModal : undefined}
      aria-labelledby="modal-modal-title"
      aria-describedby="modal-modal-description"
    >
      <Box sx={style}>
        <Box sx={{ mb: 3 }}>
          <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 2 }}>
            {isViewMode
              ? 'View After Care Form'
              : form && form.id
                ? 'Edit After Care Form'
                : 'Create New After Care Form'}
          </Typography>
        </Box>

        <Box component="form" onSubmit={handleSubmit}>
          <TextField
            fullWidth
            placeholder="Form name"
            name="name"
            value={values.name}
            onChange={handleNameChange}
            disabled={isViewMode}
            sx={{ mb: 2 }}
            label="Form Name"
            required
          />

          <TextField
            fullWidth
            placeholder="Slug will be auto-generated from form name"
            name="slug"
            value={values.slug}
            onChange={handleChange}
            disabled={isViewMode}
            sx={{ mb: 2 }}
            label="Slug"
            helperText="Slug is auto-generated from form name (can be edited)"
            FormHelperTextProps={{
              sx: { fontSize: '0.75rem', mt: 0.5 },
            }}
          />

          <Divider sx={{ my: 2 }} />
          <Typography variant="body2" color="textSecondary" gutterBottom sx={{ mb: 1 }}>
            Form Type*
          </Typography>
          <FormControl sx={{ width: '100%', mb: 3 }}>
            <RadioGroup
              aria-labelledby="form-type-label"
              name="form-type-radio-group"
              value={values.type}
              onChange={e => setFieldValue('type', e.target.value)}
              row
            >
              <FormControlLabel value="after_care" control={<Radio />} label="After Care" />
              <FormControlLabel value="pre_care" control={<Radio />} label="Pre-care" />
            </RadioGroup>
          </FormControl>

          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" color="textSecondary" gutterBottom>
              Description
            </Typography>
            {isViewMode ? (
              <Box
                sx={{
                  border: '1px solid #e0e0e0',
                  borderRadius: 1,
                  p: 2,
                  minHeight: 200,
                  maxHeight: 400,
                  overflow: 'auto',
                }}
                dangerouslySetInnerHTML={{ __html: values.description || '' }}
              />
            ) : (
              <Box
                className="custom-rich-text-editor"
                sx={{
                  border: '1px solid #e9ecef',
                  borderRadius: '6px',
                  overflow: 'hidden',
                  '& .ck-editor': {
                    border: 'none',
                  },
                  '& .ck-editor__main': {
                    border: 'none',
                  },
                  '& .ck-content': {
                    minHeight: '400px',
                    padding: '12px 16px',
                    fontSize: '14px',
                    fontFamily: '"Noto Sans", sans-serif',
                    lineHeight: '1.5',
                    color: '#212529',
                  },
                  '& .ck-toolbar': {
                    border: 'none',
                    borderBottom: '1px solid #e9ecef',
                    padding: '8px',
                    backgroundColor: '#fff',
                    borderRadius: '6px 6px 0 0',
                  },
                  '& .ck-toolbar__separator': {
                    borderColor: '#e9ecef',
                    margin: '0 2px',
                  },
                  '& .ck-button': {
                    padding: '4px',
                    minWidth: '28px',
                    height: '28px',
                    borderRadius: '4px',
                    '&:hover': {
                      backgroundColor: '#f8f9fa',
                    },
                  },
                  '& .ck-button__label': {
                    fontSize: '14px',
                  },
                }}
              >
                <CKEditor
                  editor={ClassicEditor}
                  data={values.description}
                  onReady={editor => {}}
                  onChange={(_, editor) => {
                    const data = editor.getData();
                    setFieldValue('description', data);
                  }}
                  disabled={isViewMode}
                  config={{
                    toolbar: [
                      'undo',
                      'redo',
                      '|',
                      'heading',
                      '|',
                      'bold',
                      'italic',
                      'underline',
                      'strikethrough',
                      '|',
                      'bulletedList',
                      'numberedList',
                      '|',
                      'link',
                      'image',
                      'insertTable',
                      'blockQuote',
                      'horizontalLine',
                    ],
                    fontSize: {
                      options: [10, 12, 14, 'default', 18, 24, 32],
                      supportAllValues: false, // true nếu muốn nhập tự do
                    },
                    heading: {
                      options: [
                        { model: 'paragraph', title: 'Normal text' },
                        { model: 'heading1', view: 'h1', title: 'Heading 1' },
                        { model: 'heading2', view: 'h2', title: 'Heading 2' },
                        { model: 'heading3', view: 'h3', title: 'Heading 3' },
                        { model: 'heading4', view: 'h4', title: 'Heading 4' },
                        { model: 'heading5', view: 'h5', title: 'Heading 5' },
                        { model: 'heading6', view: 'h6', title: 'Heading 6' },
                      ],
                    },
                    alignment: {
                      options: ['left', 'center', 'right', 'justify'],
                    },
                  }}
                />
              </Box>
            )}
          </Box>

          {!isViewMode && (
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
              <Button variant="outlined" onClick={handleCloseModal} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button
                variant="contained"
                color="primary"
                type="submit"
                disabled={isSubmitting}
                startIcon={isSubmitting ? <CircularProgress size={20} /> : null}
              >
                {isSubmitting ? 'Saving...' : form && form.id ? 'Update' : 'Create'}
              </Button>
            </Box>
          )}

          {isViewMode && (
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
              <Button variant="contained" onClick={handleCloseModal}>
                Close
              </Button>
            </Box>
          )}
        </Box>
      </Box>
    </Modal>
  );
};

export default ModalEditAfterCareForm;
