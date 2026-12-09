import React, { useState } from 'react';
import Container from '../../components/Container/Container';
import CouponList from './Children/CouponList';
import CouponStats from './Children/CouponStats';
import TabMenu from '../../components/@extended/TabMenu';
import { couponTabs } from '../../constants/tabItem';
import { useTitle } from '../../hooks';
import { useLocation } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';

const CouponManagement = () => {
  useTitle('Coupon Management');
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const renderContent = () => {
    switch (pathname) {
      case '/tools/coupon-management':
        return <CouponList />;
      case '/tools/coupon-stats':
        return <CouponStats />;
      default:
        return <CouponList />;
    }
  };

  return (
    <Container maxWidth="1200px !important">
      <TabMenu
        centered
        tabsData={couponTabs}
        initialIndex={pathname === '/tools/coupon-management' ? 0 : 1}
        onTabChange={idx => navigate(couponTabs[idx].route)}
      />
      {renderContent()}
    </Container>
  );
};

export default CouponManagement;
