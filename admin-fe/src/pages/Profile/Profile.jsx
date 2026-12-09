import React, { useEffect, useMemo, useState } from 'react'
import tenantServices from '../../services/Tenant.services';
import { ADMIN_EMAIL, USER_ID, USER_NAME, commonSettings } from '../../utils/settings';
import { useSelector } from 'react-redux';

const Profile = () => {
  const { userProfile } = useSelector((state) => state.UserReducer)
  const [formValues, setFormValues] = useState({ name: '' });
  const [formErrors, setFormErrors] = useState({ name: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverMessage, setServerMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    if (!userProfile) return;
    setFormValues({
      name: userProfile?.name || '',
    });
  }, [userProfile]);

  const initialSnapshot = useMemo(() => ({
    name: userProfile?.name || '',
  }), [userProfile]);

  const isDirty = useMemo(() => {
    if (!userProfile) return false;
    return (
      (formValues.name || '') !== initialSnapshot.name
    );
  }, [formValues, userProfile, initialSnapshot]);

  const validateName = (name) => {
    if (!name || name.trim().length === 0) return 'Name is required';
    if (name.trim().length < 2) return 'Name must be at least 2 characters';
    return '';
  };



  const handleChange = (field, value) => {
    setFormValues(prev => ({ ...prev, [field]: value }));
    setFormErrors(prev => ({ ...prev, [field]: '' }));
    setServerMessage({ type: '', text: '' });
  };

  const handleValidateAll = () => {
    const nameError = validateName(formValues.name);
    // Email is identifier and not editable -> skip email validation
    const emailError = '';
    const nextErrors = { name: nameError, email: emailError };
    setFormErrors(nextErrors);
    return !nameError && !emailError;
  };

  const handleSubmit = async () => {
    if (!userProfile) return;
    const isValid = handleValidateAll();
    if (!isValid) {
      setServerMessage({ type: 'error', text: 'Please fix the errors above.' });
      return;
    }
    setIsSubmitting(true);
    setServerMessage({ type: '', text: '' });
    try {
      const payload = {
        user_id: userProfile?.id,
        name: formValues.name.trim(),
        last_name: ""
      };
      const res = await tenantServices.updateInformationProfile(payload);
      const updatedUser = res?.data?.user || {};

      const setWithExistingTTL = (key, value) => {
        if (value === undefined || value === null || value === '') return;
        const existing = commonSettings.getStorageJson(key);
        const ttlMs = existing?.expiry ? Math.max(existing.expiry - Date.now(), 0) : undefined;
        if (ttlMs && ttlMs > 0) {
          commonSettings.setStorage(key, value, ttlMs);
        } else {
          commonSettings.setStorage(key, value);
        }
      };

      setWithExistingTTL(USER_ID, updatedUser.id);
      setWithExistingTTL(USER_NAME, updatedUser.name);
      setWithExistingTTL(ADMIN_EMAIL, updatedUser.email);
      setServerMessage({ type: 'success', text: 'Profile updated successfully.' });
      window.location.reload()
    } catch {
      setServerMessage({ type: 'error', text: 'Failed to update profile. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="bg-white rounded-xl shadow-lg p-8 w-full max-w-md">
        <h2 className="text-2xl font-bold mb-6 text-center">Profile</h2>
        <div className="space-y-4">
          <div className="flex flex-col">
            <span className="text-gray-500 text-sm">Name</span>
            <span className="font-medium text-base">{userProfile?.name || ''}</span>
          </div>
          {/* <div className="flex flex-col">
            <span className="text-gray-500 text-sm">Roles</span>
            <span className="font-medium text-base">{Array.isArray(user?.roles) ? user.roles.join(', ') : (user?.roles || '')}</span>
          </div> */}
        </div>

        <div className="mt-10 border-t pt-6">
          <h3 className="text-lg font-semibold mb-4">Edit profile</h3>

          <div className="space-y-5">
            <div className="flex flex-col">
              <label htmlFor="name" className="text-sm text-gray-600">Name<span className="text-red-500">*</span></label>
              <input
                id="name"
                name="name"
                type="text"
                value={formValues.name}
                onChange={(e) => handleChange('name', e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter your name"
                tabIndex={0}
                aria-label="Name"
                aria-invalid={!!formErrors.name}
                aria-describedby={formErrors.name ? 'name-error' : undefined}
              />
              {formErrors.name && (
                <span id="name-error" className="mt-1 text-sm text-red-600">{formErrors.name}</span>
              )}
            </div>
            {serverMessage.text && (
              <div
                className={
                  serverMessage.type === 'success'
                    ? 'rounded-md bg-green-50 text-green-800 px-3 py-2 text-sm'
                    : 'rounded-md bg-red-50 text-red-800 px-3 py-2 text-sm'
                }
                role="alert"
              >
                {serverMessage.text}
              </div>
            )}
            <div className="flex gap-3 pt-2">
              <button
                className={`flex-1 py-2 px-4 rounded-lg font-semibold shadow text-white transition-colors ${isSubmitting || !isDirty ? 'bg-gray-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}
                tabIndex={0}
                aria-label="Save changes"
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitting || !isDirty}
              >
                {isSubmitting ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Profile