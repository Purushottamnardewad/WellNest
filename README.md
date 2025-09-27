# WellNest

A modern, professional & responsive Hospital Management System built specifically for healthcare professionals. WellNest provides doctors with a comprehensive digital platform to manage their practice efficiently.

![WellNest Logo](public/vite.svg)

## 🌟 Features

### 🔐 **Secure Authentication**
- Role-based access control (Doctor, Patient, Moderator)
- JWT token authentication with automatic logout
- Protected routes for sensitive medical data

### 📊 **Comprehensive Dashboard**
- Real-time statistics overview
- Today's appointments at a glance
- Patient queue management
- Earnings tracking
- Quick action buttons for common tasks

### 👥 **Patient Management**
- Complete patient records system
- Medical history tracking
- Document upload and management
- Advanced patient search functionality
- Patient queue with wait times

### 📅 **Appointment System**
- Appointment scheduling and management
- Status tracking (Upcoming, Ongoing, Completed)
- Patient appointment history
- Calendar integration

### 💊 **E-Prescriptions**
- Digital prescription creation
- Medication management
- Prescription history
- PDF generation for prescriptions

### 💰 **Financial Management**
- Earnings tracking and analytics
- Revenue charts and trends
- Billing system integration
- Export functionality for reports

### 🏖️ **Leave Management**
- Leave request submission
- Approval workflow
- Calendar view of approved leaves
- Leave history tracking

### ⭐ **Reviews & Feedback**
- Patient review system
- Rating analytics
- Feedback management
- Performance insights

### ⚙️ **Settings & Profile**
- Doctor profile management
- Contact information updates
- Specialty and credentials
- Account preferences

## 🛠️ Tech Stack

- **Framework**: React 19.1.1
- **Language**: TypeScript
- **Build Tool**: Vite 5.4.20
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui + Radix UI
- **Icons**: Lucide React
- **Animations**: Framer Motion
- **Routing**: React Router DOM v7
- **Charts**: Recharts
- **Date Handling**: date-fns
- **State Management**: React Context API

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm, yarn, or pnpm

### Installation

1. **Clone the repository**
   ```bash
   git clone <https://github.com/Purushottamnardewad/WellNest-DoctorInterface.git>
   cd HospitalManagementApp/Frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. **Open your browser**
   Navigate to `http://localhost:5173` (or the port shown in terminal)

### Build for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## 🎭 Demo Accounts

### Doctor Login
- **Name**: Dr. Pradeep Sangnod
- **Email**: pradeep.sangnod@wellnest.com
- **Role**: Doctor
- **Specialty**: Cardiology

### Sample Patients
- **Jonathan Amral** - Hypertension
- **Smriti Mandhana** - Diabetes Type 2
- **Virat Kohli** - Arthritis
- **Brock Lesnar** - Migraines
- **Sabrina Carpenter** - Asthma

## 📁 Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── auth/           # Authentication components
│   ├── layout/         # Layout components (Header, Sidebar)
│   ├── shared/         # Shared components
│   └── ui/             # shadcn/ui components
├── context/            # React Context providers
├── hooks/              # Custom React hooks
├── pages/              # Page components
│   └── doctor/         # Doctor-specific pages
├── types/              # TypeScript type definitions
├── utils/              # Utility functions and API calls
└── lib/               # Library configurations
```

## 🎨 Design System

WellNest uses a carefully crafted design system with:

- **Primary Color**: Teal (#14b8a6) - Medical and trustworthy
- **Typography**: System fonts for readability
- **Spacing**: Consistent 4px grid system
- **Components**: Accessible and responsive design
- **Animations**: Smooth transitions and micro-interactions

## 🔧 Development Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## 🧪 Features in Development

- [ ] Real-time notifications
- [ ] Video consultation integration
- [ ] Advanced analytics dashboard
- [ ] Multi-language support
- [ ] Mobile app companion
- [ ] Integration with hospital systems

## 🤝 Contributing

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request


## 🙏 Acknowledgments

- Design inspired by modern healthcare applications
- UI components powered by shadcn/ui
- Icons provided by Lucide React
- Built with love for healthcare professionals

