import UserDoctorManagement from '../../../components/moderator_interface/UserDoctorManagement/UserDoctorManagement';

/**
 * ModeratorDashboardPage - Main entry point for moderator interface
 * 
 * This page serves as a wrapper for the existing moderator components,
 * enabling them to be accessed through the routing system without
 * modifying the existing moderator component logic.
 */
const ModeratorDashboardPage: React.FC = () => {
  return (
    <div className="moderator-dashboard">
      <UserDoctorManagement />
    </div>
  );
};

export default ModeratorDashboardPage;