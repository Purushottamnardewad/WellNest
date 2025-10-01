// src/App.tsx

import UserDoctorManagement from './components/moderator_interface/UserDoctorManagement/UserDoctorManagement';
import './App.css'; // If you have an App.css file

function App() {
  return (
    <div>
      {/* You can add a Navbar or Sidebar component here later */}
      <main>
        <UserDoctorManagement />
      </main>
    </div>
  );
}

export default App;