import React, { useState } from 'react';
import Container from '../../components/Container/Container';
import SaleList from './Children/SaleList';
import TabMenu from '../../components/@extended/TabMenu';
import { salesTabs } from '../../constants/tabItem';
import { Fab, Zoom } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { useNavigate } from 'react-router-dom';
import { pathRoutes } from '../../constants/breadcrumbPaths';
import ModalAddKPI from './Children/AddKPI';
import KPIDashboard from './KPIDashboard';
import { useLocation } from 'react-router-dom';

const SaleManagement = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const renderContent = () => {
    switch (pathname) {
      case '/tools/kpi-dashboard':
        return <KPIDashboard />;
      case '/tools/kpi-dashboard/business-analytics':
        return <KPIDashboard />;
      case '/tools/sale-management':
        return <SaleList />;
    }
  };

  return (
    <Container maxWidth="1392px !important">
      <TabMenu
        centered
        tabsData={salesTabs}
        initialIndex={
          pathname === '/tools/kpi-dashboard'
            ? 0
            : pathname === '/tools/kpi-dashboard/business-analytics'
              ? 0
              : 1
        }
        onTabChange={idx => navigate(salesTabs[idx].route)}
      />
      {renderContent()}
    </Container>
  );
};

export default SaleManagement;
