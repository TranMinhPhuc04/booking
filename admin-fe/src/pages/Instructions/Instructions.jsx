import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTitle } from '../../hooks';
import InstructionsServices from '../../services/Instructions.services';
import {
  Button,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  DialogContentText,
  Menu,
  MenuItem,
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import FileUploadIcon from '@mui/icons-material/FileUpload';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import ModalEditAfterCareForm from '../../components/Modal/ModalEditAfterCareForm/ModalEditInstructionsForm';
import { useNotification } from '../../context/NotificationContext';
import { useTenant } from '../../context/TenantContext';
import { usePermissions } from '../../context/PermissionContext';

const Instructions = () => {
  useTitle('Instructions');
  const navigate = useNavigate();
  const { canManage } = usePermissions();
  const canCreate = canManage('instructions', 'create');
  const canDelete = canManage('instructions', 'delete');
  const canEdit = canManage('instructions', 'edit');
  const { notification } = useNotification();
  const { tenantId } = useTenant();
  const [listAfterCareForm, setListAfterCareForm] = useState([]);
  const [openModalEdit, setOpenModalEdit] = useState(false);
  const [openModalDelete, setOpenModalDelete] = useState(false);
  const [selectedForm, setSelectedForm] = useState(null);
  const [anchorEl, setAnchorEl] = useState(null);
  const [menuFormId, setMenuFormId] = useState(null);
  const [isViewMode, setIsViewMode] = useState(false);

  const fetchListAfterCareForm = async () => {
    try {
      const response = await InstructionsServices.getListAfterCareForm();
      setListAfterCareForm(response.data?.data.after_cares || []);
    } catch (error) {
      // setListAfterCareForm(sampleData);

      notification({
        message: 'Using sample data for testing',
        severity: 'info',
      });
    }
  };

  useEffect(() => {
    fetchListAfterCareForm();
  }, [tenantId]);

  const handleMenuOpen = (event, formId) => {
    setAnchorEl(event.currentTarget);
    setMenuFormId(formId);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setMenuFormId(null);
  };

  const handleEdit = form => {
    setSelectedForm(form);
    setIsViewMode(false);
    setOpenModalEdit(true);
    handleMenuClose();
  };

  const handleView = form => {
    setSelectedForm(form);
    setIsViewMode(true);
    setOpenModalEdit(true);
    handleMenuClose();
  };

  const handleDeleteClick = form => {
    setSelectedForm(form);
    setOpenModalDelete(true);
    handleMenuClose();
  };

  const handleDeleteConfirm = async () => {
    try {
      await InstructionsServices.deleteAfterCareForm(selectedForm.id);
      notification({
        message: 'Form deleted successfully',
        severity: 'success',
      });
      setOpenModalDelete(false);
      setSelectedForm(null);
      fetchListAfterCareForm();
    } catch (error) {
      console.error('Error deleting form:', error);
      notification({
        message: 'Error deleting form',
        severity: 'error',
      });
    }
  };

  const handleDeleteCancel = () => {
    setOpenModalDelete(false);
    setSelectedForm(null);
  };

  const handleCreateForm = () => {
    setSelectedForm(null);
    setIsViewMode(false);
    setOpenModalEdit(true);
  };

  const handleFormSaved = () => {
    setOpenModalEdit(false);
    setSelectedForm(null);
    fetchListAfterCareForm();
  };

  const truncateText = (text, maxLength = 150) => {
    if (!text) return '';
    const strippedText = text.replace(/<[^>]*>/g, ''); // Remove HTML tags
    if (strippedText.length <= maxLength) return strippedText;
    return strippedText.substring(0, maxLength) + '...';
  };

  return (
    <div className="w-full p-6">
      {/* Header Section */}
      <div className="mb-6">
        <div className="flex flex-wrap gap-4 items-center justify-between mb-4">
          {/* Tabs */}
          <div className="flex gap-2 items-center">
            <button
              type="button"
              className="px-3 py-1.5 rounded-full border border-gray-200 bg-white text-gray-900 text-sm shadow-sm"
            >
              Instructions
            </button>
          </div>

          {canCreate && (
            <div className="flex gap-3">
              <Button
                variant="contained"
                color="primary"
                startIcon={<AddIcon />}
                onClick={handleCreateForm}
                className="!bg-[#f36f40] hover:!bg-[#f05123] normal-case"
              >
                Create a form
              </Button>
            </div>
          )}
        </div>

        <div className="border-t border-gray-200"></div>
      </div>

      {/* Forms Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {listAfterCareForm.length === 0 ? (
          <div className="col-span-full text-center py-12 text-gray-600">
            No forms yet. Create a new form!
          </div>
        ) : (
          listAfterCareForm.map(form => (
            <div
              key={form.id}
              className={`h-full cursor-pointer rounded-xl transition-shadow ${form.is_featured ? 'bg-[#fefaf5]' : 'bg-[#fafafa]'} hover:shadow-lg`}
              onClick={() => handleView(form)}
            >
              <div className="p-8">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center">
                    {form.is_featured ? (
                      <StarIcon sx={{ color: '#f36f40', fontSize: 20 }} />
                    ) : (
                      <StarBorderIcon sx={{ color: '#f5f5f5', fontSize: 20 }} />
                    )}
                  </div>
                  <div className="flex gap-2">
                    <IconButton
                      size="small"
                      onClick={e => {
                        e.stopPropagation();
                        handleView(form);
                      }}
                      className="!text-[#a4a7ae] hover:!bg-black/5"
                    >
                      <VisibilityIcon fontSize="small" />
                    </IconButton>
                    {(canEdit || canDelete) && (
                      <IconButton
                        size="small"
                        onClick={e => {
                          e.stopPropagation();
                          handleMenuOpen(e, form.id);
                        }}
                        className="!text-[#a4a7ae] hover:!bg-black/5"
                      >
                        <MoreVertIcon fontSize="small" />
                      </IconButton>
                    )}
                  </div>
                </div>

                <h6 className="font-semibold mb-3 text-[16px] leading-6 text-[#181d27]">
                  {form.name || 'Untitled Form'}
                </h6>
                <div
                  className="text-[16px] leading-6 text-[#181d27]"
                  dangerouslySetInnerHTML={{ __html: truncateText(form.description) }}
                />
              </div>
            </div>
          ))
        )}
      </div>

      {/* Menu for Actions */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
      >
        {canEdit && (
          <MenuItem
            onClick={() => {
              const form = listAfterCareForm.find(f => f.id === menuFormId);
              if (form) handleEdit(form);
            }}
          >
            <EditIcon fontSize="small" className="mr-2" />
            Edit
          </MenuItem>
        )}
        {canDelete && (
          <MenuItem
            onClick={() => {
              const form = listAfterCareForm.find(f => f.id === menuFormId);
              if (form) handleDeleteClick(form);
            }}
            sx={{ color: 'error.main' }}
          >
            <DeleteIcon fontSize="small" className="mr-2" />
            Delete
          </MenuItem>
        )}
      </Menu>

      {/* Edit/View Modal */}
      <ModalEditAfterCareForm
        open={openModalEdit}
        handleClose={() => {
          setOpenModalEdit(false);
          setSelectedForm(null);
        }}
        form={selectedForm}
        isViewMode={isViewMode}
        onFormSaved={handleFormSaved}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={openModalDelete}
        onClose={handleDeleteCancel}
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
      >
        <DialogTitle id="delete-dialog-title">Delete After Care Form</DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-dialog-description">
            Are you sure you want to delete the form "{selectedForm?.name}"? This action cannot be
            undone.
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
  );
};

export default Instructions;
