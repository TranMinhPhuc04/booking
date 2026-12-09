import React, { useEffect, useRef, useState } from 'react';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';
import { Box, Paper, Typography, Container, Button } from '@mui/material';
import tenantServices from '../../services/Tenant.services';
import { marked } from 'marked';
import { Notification } from '../../components';
import { useTenant } from '../../context/TenantContext';


const PrivacyAndTerm = () => {
  const notificationRef = useRef();
  const tenantId = useTenant();
  const [editorData, setEditorData] = useState('');
  const [editorDataTerms, setEditorDataTerms] = useState('');

  // 1. Fetch mỗi khi tenantId thay đổi
  useEffect(() => {
    if (!tenantId) return;
    (async () => {
      try {
        const res = await tenantServices.getTenant(tenantId);
        setEditorData(marked(res.pac || ''));
        setEditorDataTerms(marked(res.toc || ''));
      } catch (err) {
        console.error('Fetch tenant failed', err);
      }
    })();
  }, [tenantId]);

  const handleSavePrivacyAndPolicy = async () => {
    try {
      await tenantServices.handleUpdateTenant({ pac: editorData });
      notificationRef.current.showNotification('Privacy and Policy saved successfully', 'success');
    } catch (error) {
      console.error('Error saving Privacy and Policy:', error);
    }
  };

  // 3. Lưu Terms & Conditions
  const handleSaveTermsAndConditions = async () => {
    try {
      await tenantServices.handleUpdateTenant({ toc: editorDataTerms });
      notificationRef.current.showNotification(
        'Terms and Conditions saved successfully',
        'success'
      );
    } catch (error) {
      console.error('Error saving Terms and Conditions:', error);
    }
  };

  return (
    <Container maxWidth="xl">
      {/* Privacy and Policy */}
      <Paper elevation={3} sx={{ p: 3, mb: 2 }}>
        <Typography variant="h4" gutterBottom>
          Privacy and Policy
        </Typography>
        <Box sx={{ border: '1px solid #ccc', borderRadius: 1 }}>
          <CKEditor
            key={`privacy-${tenantId}`} // remount khi brand đổi
            editor={ClassicEditor}
            data={editorData}
            onChange={(_, editor) => setEditorData(editor.getData())}
          />
        </Box>
        <Button
          variant="contained"
          sx={{ mt: 2, textTransform: 'none' }}
          onClick={handleSavePrivacyAndPolicy}
        >
          Save Privacy and Policy
        </Button>
      </Paper>

      {/* Terms and Conditions */}
      <Paper elevation={3} sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom>
          Terms and Conditions
        </Typography>
        <Box sx={{ border: '1px solid #ccc', borderRadius: 1 }}>
          <CKEditor
            key={`terms-${tenantId}`} // remount khi brand đổi
            editor={ClassicEditor}
            data={editorDataTerms}
            onChange={(_, editor) => setEditorDataTerms(editor.getData())}
          />
        </Box>
        <Button
          variant="contained"
          sx={{ mt: 2, textTransform: 'none' }}
          onClick={handleSaveTermsAndConditions}
        >
          Save Terms and Conditions
        </Button>
      </Paper>

      {/* Notification */}
      <Notification
        ref={notificationRef}
        open={false}
        onClose={() => { }}
        message=""
        severity="info"
      />
    </Container>
  );
};

export default PrivacyAndTerm;
