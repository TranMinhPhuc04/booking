import React, { useState, useMemo, useEffect } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import BrandLocationSelect from './BrandLocationSelect';
import { useTenant } from '../../../context/TenantContext';
import { useLocation } from '../../../context/LocationContext';
import _ from 'lodash';

const INITIAL_PERSON = {
  id: 1,
  email: '',
  locations: [],
};

const ModalInviteSale = ({ open, onClose }) => {
  const { tenants } = useTenant();
  const { locations } = useLocation();

  // Chuyển đổi data để truy cập nhanh hơn
  const tenantsById = useMemo(() => _.keyBy(tenants, 'tenant_id'), [tenants]);
  const activeLocations = useMemo(() => _.filter(locations, { status: 'ACTIVE' }), [locations]);
  const locationsByTenant = useMemo(
    () => _.groupBy(activeLocations, 'tenant_id'),
    [activeLocations]
  );

  const [people, setPeople] = useState([INITIAL_PERSON]);

  // Reset data khi đóng modal
  useEffect(() => {
    if (!open) {
      setPeople([{ ...INITIAL_PERSON }]);
    }
  }, [open]);

  const handleClose = () => {
    setPeople([{ ...INITIAL_PERSON }]);
    onClose();
  };

  const handleAddPerson = () => {
    setPeople([
      ...people,
      {
        id: _.uniqueId('person_'),
        email: '',
        locations: [],
      },
    ]);
  };

  const handleRemovePerson = id => {
    setPeople(_.filter(people, person => person.id !== id));
  };

  const handleEmailChange = (id, value) => {
    const personIndex = _.findIndex(people, { id });
    if (personIndex !== -1) {
      const newPeople = [...people];
      newPeople[personIndex].email = value;
      setPeople(newPeople);
    }
  };

  const handleAddLocation = personId => {
    setPeople(
      people.map(person => {
        if (person.id === personId) {
          return {
            ...person,
            locations: [...person.locations, { id: _.uniqueId('location_') }],
          };
        }
        return person;
      })
    );
  };

  const handleRemoveLocation = (personId, locationId) => {
    const personIndex = _.findIndex(people, { id: personId });
    if (personIndex !== -1) {
      const newPeople = [...people];
      newPeople[personIndex].locations = _.filter(
        newPeople[personIndex].locations,
        loc => loc.id !== locationId
      );
      setPeople(newPeople);
    }
  };

  const handleSubmit = () => {
    // Validate data trước khi submit
    const isValid = _.every(people, person => {
      return !_.isEmpty(person.email) && !_.isEmpty(person.locations);
    });

    if (isValid) {
      handleClose();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        className: 'rounded-xl shadow-xl',
        sx: {
          minWidth: '480px',
        },
      }}
    >
      <DialogTitle className="flex justify-between items-center border-b px-6 py-4 bg-gray-50">
        <span className="text-lg font-semibold text-gray-900">Invite sales</span>
        <IconButton
          onClick={handleClose}
          size="small"
          className="hover:bg-gray-200 transition-colors"
        >
          <CloseIcon className="text-gray-500" />
        </IconButton>
      </DialogTitle>

      <DialogContent className="px-6 py-5">
        <div className="p-4">
          <div className="space-y-6">
            {people.map(person => (
              <div
                key={person.id}
                className="relative space-y-4 bg-gray-50/80 rounded-xl border border-gray-200 p-4 shadow-sm"
              >
                {people.length > 1 && (
                  <button
                    onClick={() => handleRemovePerson(person.id)}
                    className="absolute right-2 top-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 p-1.5 rounded-full transition-colors"
                  >
                    <CloseIcon fontSize="small" />
                  </button>
                )}

                <div className="text-lg font-semibold text-black">Email</div>
                <div className="relative">
                  <input
                    type="email"
                    value={person.email}
                    onChange={e => handleEmailChange(person.id, e.target.value)}
                    placeholder="e.g., pham@gmail.com"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F36F40] focus:border-transparent text-sm transition-all bg-white"
                  />
                </div>

                <div className="space-y-3 mt-2">
                  {person.locations.map(location => (
                    <BrandLocationSelect
                      key={location.id}
                      onRemove={() => handleRemoveLocation(person.id, location.id)}
                      tenants={tenants}
                      locations={activeLocations}
                      locationsByTenant={locationsByTenant}
                      tenantsById={tenantsById}
                    />
                  ))}
                </div>

                <button
                  onClick={() => handleAddLocation(person.id)}
                  className="text-[#F36F40] text-sm font-medium hover:text-[#E85F30] hover:underline flex items-center gap-1 transition-colors mt-2"
                >
                  <span className="text-lg">+</span>
                  Add brand/location
                </button>
              </div>
            ))}

            <button
              onClick={handleAddPerson}
              className="text-[#F36F40] text-sm font-medium hover:text-[#E85F30] hover:underline flex items-center gap-1 mt-4 transition-colors"
            >
              <span className="text-lg">+</span>
              Add another person
            </button>
          </div>
        </div>
      </DialogContent>

      <DialogActions className="border-t px-6 py-4 gap-3 bg-gray-50">
        <button
          onClick={handleClose}
          className="min-w-[100px] px-5 py-2.5 border border-[#F36F40] text-[#F36F40] rounded-lg hover:bg-[#FFF8F6] text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#F36F40] focus:ring-offset-2"
        >
          Cancel
        </button>
        <button
          onClick={handleSubmit}
          className="min-w-[100px] px-5 py-2.5 bg-[#F36F40] text-white rounded-lg hover:bg-[#E85F30] text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#F36F40] focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={!_.every(people, person => person.email)}
        >
          Add
        </button>
      </DialogActions>
    </Dialog>
  );
};

export default ModalInviteSale;
