import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Tabs,
  Tab,
  Divider,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import { Check, ExpandMore } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';

const PermissionManager = ({
  permissions, // Data từ API
  onSave, // Callback save khi có thay đổi
  onDataChange, // Callback để parent nhận data thay đổi
}) => {
  // Debug logs
  console.log('PermissionManager props:', { permissions });
  const { t, i18n } = useTranslation('global');
  const tRole = (key, def) => t(`roleAccess.editAccess.${key}`, { defaultValue: def });
  const isVI = i18n.language?.startsWith('vi');

  // ===== Permission helpers (từ EditAccess.jsx) =====
  const objectToArray = obj =>
    Object.entries(obj || {}).map(([key, value]) => ({ key, ...(value || {}) }));

  const collectLeafFlags = node => {
    if (!node || typeof node !== 'object') return [];
    if (typeof node.value === 'boolean') return [node.value];
    if (node.value && typeof node.value === 'object') {
      return Object.values(node.value).flatMap(child => collectLeafFlags(child));
    }
    return [];
  };

  const computeAccessLevel = node => {
    const flags = collectLeafFlags(node);
    console.log('computeAccessLevel - flags:', flags, 'for node:', node?.name || node?.key);
    if (flags.length === 0) return 'no';
    if (flags.every(Boolean)) return 'all';
    if (flags.every(v => !v)) return 'no';
    return 'some';
  };

  const setAllLeaves = (node, next) => {
    if (!node || typeof node !== 'object') return node;
    const draft = structuredClone(node);
    const dfs = n => {
      if (!n) return;
      if (typeof n.value === 'boolean') {
        n.value = next;
        return;
      }
      if (n.value && typeof n.value === 'object') {
        Object.values(n.value).forEach(dfs);
      }
    };
    dfs(draft);
    return draft;
  };

  // State management
  const [draftPermissions, setDraftPermissions] = useState(permissions || {});
  const [moduleTabStates, setModuleTabStates] = useState({});

  // Đồng bộ khi permissions thay đổi
  useEffect(() => {
    if (permissions) {
      setDraftPermissions(structuredClone(permissions));
      // Chỉ initialize tab states nếu chưa có
      setModuleTabStates(prevStates => {
        const newTabStates = { ...prevStates };
        Object.entries(permissions).forEach(([key, module]) => {
          if (newTabStates[key] === undefined) {
            newTabStates[key] = computeAccessLevel(module);
          }
        });
        return newTabStates;
      });
    }
  }, [permissions]);

  const handleSetModuleAccessLevel = (moduleKey, level) => {
    console.log('🔥 handleSetModuleAccessLevel called:', { moduleKey, level });
    // Set tab state cho module này
    setModuleTabStates(prev => ({
      ...prev,
      [moduleKey]: level,
    }));

    setDraftPermissions(prev => {
      if (!prev || !prev[moduleKey]) {
        return prev;
      }
      const updated = { ...prev };
      if (level === 'all') {
        updated[moduleKey] = setAllLeaves(prev[moduleKey], true);
      } else if (level === 'no') {
        updated[moduleKey] = setAllLeaves(prev[moduleKey], false);
      } else if (level === 'some') {
        // Giữ nguyên trạng thái hiện tại để user có thể edit
        // Không reset về permissions ban đầu
        console.log('Some access selected - keeping current state');
      }

      // Gọi onDataChange để parent nhận data thay đổi
      if (onDataChange) {
        onDataChange(updated);
      }

      return updated;
    });
  };

  const handleToggleLeaf = (moduleKey, path, checked) => {
    setDraftPermissions(prev => {
      if (!prev || !prev[moduleKey]) return prev;
      const mod = structuredClone(prev[moduleKey]);
      let cursor = mod;
      for (let i = 0; i < path.length - 1; i += 1) {
        const key = path[i];
        cursor.value = cursor.value || {};
        cursor.value[key] = cursor.value[key] || {};
        cursor = cursor.value[key];
      }
      const last = path[path.length - 1];
      cursor.value = cursor.value || {};
      cursor.value[last] = cursor.value[last] || {};
      cursor.value[last].value = !!checked;

      // Tự động cập nhật tab state dựa trên giá trị thực tế
      const updatedPermissions = { ...prev, [moduleKey]: mod };
      const newAccessLevel = computeAccessLevel(mod);
      setModuleTabStates(prevStates => ({
        ...prevStates,
        [moduleKey]: newAccessLevel,
      }));

      // Gọi onDataChange để parent nhận data thay đổi
      if (onDataChange) {
        onDataChange(updatedPermissions);
      }

      return updatedPermissions;
    });
  };

  // Dynamic Permission Table Component
  const PermissionTableDynamic = ({ moduleKey, moduleNode }) => {
    const groups = objectToArray(moduleNode?.value);

    return (
      <Box sx={{ border: '1px solid #E9EAEB', borderRadius: '8px', overflow: 'hidden' }}>
        {groups.map(group => {
          const items = objectToArray(group.value);
          const groupTitle = isVI
            ? tRole(`permissions.${moduleKey}.${group.key}.name`, group.name || group.key)
            : group.name || group.key;

          return (
            <Accordion
              key={group.key}
              defaultExpanded
              sx={{
                boxShadow: 'none',
                border: 'none',
                borderBottom: '1px solid #E9EAEB',
                '&:before': {
                  display: 'none',
                },
                '&.Mui-expanded': {
                  margin: 0,
                },
                '&:last-child': {
                  borderBottom: 'none',
                },
              }}
            >
              <AccordionSummary
                expandIcon={<ExpandMore sx={{ fontSize: 16, color: '#A4A7AE' }} />}
                sx={{
                  backgroundColor: '#FAFAFA',
                  borderBottom: '1px solid #E9EAEB',
                  minHeight: 44,
                  '& .MuiAccordionSummary-content': {
                    margin: 0,
                    alignItems: 'center',
                  },
                  '& .MuiAccordionSummary-expandIconWrapper': {
                    transform: 'none',
                    '&.Mui-expanded': {
                      transform: 'rotate(180deg)',
                    },
                  },
                }}
              >
                <Typography sx={{ fontSize: '12px', color: '#414651' }}>
                  {groupTitle}
                </Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ padding: 0 }}>
                {items.map(item => {
                  const isLeaf = typeof item.value === 'boolean';
                  const itemLabel = isVI
                    ? tRole(
                        `permissions.${moduleKey}.${group.key}.${item.key}`,
                        item.name || item.key
                      )
                    : item.name || item.key;
                  if (isLeaf) {
                    return (
                      <Box
                        key={item.key}
                        onClick={() =>
                          handleToggleLeaf(moduleKey, [group.key, item.key], !item.value)
                        }
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1.5,
                          height: 44,
                          px: 2,
                          cursor: 'pointer',
                          borderBottom: '1px solid #E9EAEB',
                        }}
                      >
                        <Box
                          sx={{
                            width: 16,
                            height: 16,
                            backgroundColor: item.value ? '#e04f16' : '#D5D7DA',
                            borderRadius: '4px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flex: '0 0 auto',
                          }}
                        >
                          {item.value && <Check sx={{ fontSize: 12, color: 'white' }} />}
                        </Box>
                        <Typography sx={{ fontSize: '12px', color: '#414651' }}>
                          {itemLabel}
                        </Typography>
                      </Box>
                    );
                  }

                  // Nếu không phải leaf và có value object, render subs
                  if (item.value && typeof item.value === 'object') {
                    const subs = objectToArray(item.value);
                    const itemTitle = isVI
                      ? tRole(
                          `permissions.${moduleKey}.${group.key}.${item.key}`,
                          item.name || item.key
                        )
                      : item.name || item.key;
                    return (
                      <Box key={item.key} sx={{ pl: 2 }}>
                        <Box
                          sx={{
                            backgroundColor: '#FFF',
                            borderBottom: '1px solid #E9EAEB',
                            display: 'flex',
                            alignItems: 'center',
                            height: 40,
                            px: 2,
                          }}
                        >
                          <Typography sx={{ fontSize: '12px', color: '#535862' }}>
                            {itemTitle}
                          </Typography>
                        </Box>
                        {subs.map(sub => {
                          const isSubLeaf = typeof sub.value === 'boolean';
                          const subLabel = isVI
                            ? tRole(
                                `permissions.${moduleKey}.${group.key}.${item.key}.${sub.key}`,
                                sub.name || sub.key
                              )
                            : sub.name || sub.key;
                          if (isSubLeaf) {
                            return (
                              <Box
                                key={sub.key}
                                onClick={() =>
                                  handleToggleLeaf(
                                    moduleKey,
                                    [group.key, item.key, sub.key],
                                    !sub.value
                                  )
                                }
                                sx={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 1.5,
                                  height: 40,
                                  px: 3,
                                  cursor: 'pointer',
                                  borderBottom: '1px solid #E9EAEB',
                                }}
                              >
                                <Box
                                  sx={{
                                    width: 16,
                                    height: 16,
                                    backgroundColor: sub.value ? '#e04f16' : '#D5D7DA',
                                    borderRadius: '4px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flex: '0 0 auto',
                                  }}
                                >
                                  {sub.value && <Check sx={{ fontSize: 12, color: 'white' }} />}
                                </Box>
                                <Typography sx={{ fontSize: '12px', color: '#414651' }}>
                                  {subLabel}
                                </Typography>
                              </Box>
                            );
                          }
                          // Nếu sub không có value boolean, chỉ hiển thị text
                          return (
                            <Box
                              key={sub.key}
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                height: 40,
                                px: 3,
                                borderBottom: '1px solid #E9EAEB',
                              }}
                            >
                              <Typography sx={{ fontSize: '12px', color: '#535862' }}>
                                {subLabel}
                              </Typography>
                            </Box>
                          );
                        })}
                      </Box>
                    );
                  }

                  // Nếu item chỉ có name, không có value, chỉ hiển thị text
                  return (
                    <Box
                      key={item.key}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        height: 44,
                        px: 2,
                        borderBottom: '1px solid #E9EAEB',
                      }}
                    >
                      <Typography sx={{ fontSize: '12px', color: '#535862' }}>
                        {itemLabel}
                      </Typography>
                    </Box>
                  );
                })}
              </AccordionDetails>
            </Accordion>
          );
        })}
      </Box>
    );
  };

  // Permission Section Component
  const PermissionSection = ({
    title,
    description,
    accessLevel,
    onChangeAccessLevel,
    children,
  }) => {
    return (
      <Box>
        {/* Desktop: Title left, Tab & Table right */}
        <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 4, alignItems: 'flex-start' }}>
          {/* Left - Title and Description (40%) */}
          <Box sx={{ width: '40%' }}>
            <Typography
              variant="body2"
              sx={{ fontSize: '14px', fontWeight: 600, color: '#414651', mb: 0.5 }}
            >
              {title}
            </Typography>
            <Typography variant="body2" sx={{ fontSize: '14px', color: '#535862' }}>
              {description}
            </Typography>
          </Box>

          {/* Right - Tab and Table (60%) */}
          <Box sx={{ width: '60%' }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <Box>
                <Tabs
                  value={accessLevel}
                  onChange={(event, newValue) => onChangeAccessLevel(newValue)}
                  sx={{
                    backgroundColor: '#FAFAFA',
                    border: '1px solid #E9EAEB',
                    borderRadius: '10px',
                    width: 'fit-content',
                    maxWidth: '100%',
                    minHeight: '44px',
                    '& .MuiTabs-indicator': {
                      display: 'none',
                    },
                    '& .MuiTabs-flexContainer': {
                      gap: 1,
                      padding: '4px',
                    },
                    '& .MuiTab-root': {
                      minHeight: '36px',
                      minWidth: 'auto',
                      px: 3,
                      py: 2,
                      borderRadius: '6px',
                      fontSize: '14px',
                      fontWeight: 600,
                      textTransform: 'none',
                      backgroundColor: 'transparent',
                      color: '#717680',
                      '&.Mui-selected': {
                        backgroundColor: 'white',
                        color: '#181D27',
                        boxShadow:
                          '0px 1px 2px -1px rgba(10, 13, 18, 0.1), 0px 1px 3px 0px rgba(10, 13, 18, 0.1)',
                      },
                      '&:hover': {
                        backgroundColor: 'rgba(0, 0, 0, 0.04)',
                      },
                    },
                  }}
                >
                  <Tab label={tRole('accessPermissions.all-access', 'All access')} value="all" />
                  <Tab label={tRole('accessPermissions.some-access', 'Some access')} value="some" />
                  <Tab label={tRole('accessPermissions.no-access', 'No access')} value="no" />
                </Tabs>
              </Box>

              {/* Table Block */}
              {accessLevel === 'some' && <Box>{children}</Box>}
            </Box>
          </Box>
        </Box>

        {/* Mobile: Title top, Tab & Table bottom */}
        <Box sx={{ display: { xs: 'block', md: 'none' } }}>
          {/* Title and Description */}
          <Box sx={{ mb: 3 }}>
            <Typography
              variant="body2"
              sx={{ fontSize: '14px', fontWeight: 600, color: '#414651', mb: 0.5 }}
            >
              {title}
            </Typography>
            <Typography variant="body2" sx={{ fontSize: '14px', color: '#535862' }}>
              {description}
            </Typography>
          </Box>

          {/* Tab and Table */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <Box>
              <Tabs
                value={accessLevel}
                onChange={(event, newValue) => {
                  console.log('🔥 Tab onChange called:', { newValue, accessLevel });
                  onChangeAccessLevel(newValue);
                }}
                sx={{
                  backgroundColor: '#FAFAFA',
                  border: '1px solid #E9EAEB',
                  borderRadius: '10px',
                  width: '100%',
                  minHeight: '44px',
                  '& .MuiTabs-indicator': {
                    display: 'none',
                  },
                  '& .MuiTabs-flexContainer': {
                    gap: 1,
                    padding: '4px',
                  },
                  '& .MuiTab-root': {
                    minHeight: '36px',
                    minWidth: 'auto',
                    px: 3,
                    py: 2,
                    borderRadius: '6px',
                    fontSize: '14px',
                    fontWeight: 600,
                    textTransform: 'none',
                    backgroundColor: 'transparent',
                    color: '#717680',
                    '&.Mui-selected': {
                      backgroundColor: 'white',
                      color: '#181D27',
                      boxShadow:
                        '0px 1px 2px -1px rgba(10, 13, 18, 0.1), 0px 1px 3px 0px rgba(10, 13, 18, 0.1)',
                    },
                    '&:hover': {
                      backgroundColor: 'rgba(0, 0, 0, 0.04)',
                    },
                  },
                }}
              >
                <Tab label={tRole('accessPermissions.all-access', 'All access')} value="all" />
                <Tab label={tRole('accessPermissions.some-access', 'Some access')} value="some" />
                <Tab label={tRole('accessPermissions.no-access', 'No access')} value="no" />
              </Tabs>
            </Box>

            {/* Table Block */}
            {accessLevel === 'some' && <Box>{children}</Box>}
          </Box>
        </Box>
      </Box>
    );
  };

  // Không cần expose method nữa vì parent đã có data qua onDataChange

  return (
    <Box>
      {/* Dynamic Permission Sections */}
      {draftPermissions &&
        objectToArray(draftPermissions).map((module, index) => {
          const computedAccessLevel = computeAccessLevel(module);
          const currentTabState =
            moduleTabStates[module.key] !== undefined
              ? moduleTabStates[module.key]
              : computedAccessLevel;
          console.log(
            `Module ${module.key}: computed=${computedAccessLevel}, current=${currentTabState}`
          );
          const sectionTitle = isVI
            ? tRole(`permissions.${module.key}.name`, module.name || module.key)
            : module.name || module.key;
          const sectionDesc = isVI
            ? tRole(
                `permissions.${module.key}.description`,
                `Manage permissions for ${module.name || module.key}.`
              )
            : `Manage permissions for ${module.name || module.key}.`;
          return (
            <React.Fragment key={module.key}>
              <PermissionSection
                title={sectionTitle}
                description={sectionDesc}
                accessLevel={currentTabState}
                onChangeAccessLevel={level => handleSetModuleAccessLevel(module.key, level)}
              >
                {currentTabState === 'some' && (
                  <PermissionTableDynamic moduleKey={module.key} moduleNode={module} />
                )}
              </PermissionSection>
              {index < objectToArray(draftPermissions).length - 1 && <Divider sx={{ my: 3 }} />}
            </React.Fragment>
          );
        })}
    </Box>
  );
};

export default PermissionManager;
