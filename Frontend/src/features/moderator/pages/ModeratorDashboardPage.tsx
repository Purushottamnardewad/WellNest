import React from 'react';
import { ModeratorLayout } from '../layouts/ModeratorLayout';
import UserDoctorManagement from '../../../components/moderator_interface/UserDoctorManagement/UserDoctorManagement';

/**
 * ModeratorDashboardPage - Main entry point for moderator interface
 * 
 * This page wraps the existing UserDoctorManagement component within
 * ModeratorLayout to align with the routing pattern used by Doctor
 * and Patient interfaces, while preserving the exact existing UI.
 */
const ModeratorDashboardPage: React.FC = () => {
  return (
    <ModeratorLayout>
      <UserDoctorManagement />
    </ModeratorLayout>
  );
};

export default ModeratorDashboardPage;