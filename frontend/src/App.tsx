import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Sidebar } from './components/common/Sidebar';
import { Header } from './components/common/Header';

import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Overview } from './pages/Overview';
import { LiveParking } from './pages/LiveParking';
import { ParkingLots } from './pages/ParkingLots';
import { ParkingSlots } from './pages/ParkingSlots';
import { RfidManagement } from './pages/RfidManagement';
import { ParkingSessions } from './pages/ParkingSessions';
import { Devices } from './pages/Devices';
import { Analytics } from './pages/Analytics';
import { ActivityLogs } from './pages/ActivityLogs';
import { Settings } from './pages/Settings';
import { DemoMode } from './pages/DemoMode';

const ProtectedLayout: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-brand-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Initializing ParkPulse IoT Network...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const getPageInfo = () => {
    switch (location.pathname) {
      case '/': return { title: 'Overview', subtitle: 'Real-time IoT metrics & occupancy' };
      case '/live': return { title: 'Live Parking Bays', subtitle: 'Ultrasonic HC-SR04 bay monitoring' };
      case '/lots': return { title: 'Parking Facilities', subtitle: 'Manage lots and garage zones' };
      case '/slots': return { title: 'Parking Slots', subtitle: 'Bay configuration & status' };
      case '/rfid': return { title: 'RFID Credentials', subtitle: 'Gate access cards & permissions' };
      case '/sessions': return { title: 'Parking Sessions', subtitle: 'Vehicular stay durations & logs' };
      case '/devices': return { title: 'IoT Devices', subtitle: 'ESP32 controllers & telemetry nodes' };
      case '/analytics': return { title: 'Analytics & Trends', subtitle: 'Occupancy patterns & revenue' };
      case '/activity': return { title: 'Activity Logs', subtitle: 'Audit trail of system events' };
      case '/demo': return { title: 'Hardware Simulator', subtitle: 'Virtual ESP32 sandbox & testing' };
      case '/settings': return { title: 'System Settings', subtitle: 'Parameters & API configuration' };
      default: return { title: 'ParkPulse Dashboard', subtitle: 'IoT Smart Parking Management' };
    }
  };

  const { title, subtitle } = getPageInfo();

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header title={title} subtitle={subtitle} />
        <main className="flex-1 overflow-y-auto">
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/live" element={<LiveParking />} />
            <Route path="/lots" element={<ParkingLots />} />
            <Route path="/slots" element={<ParkingSlots />} />
            <Route path="/rfid" element={<RfidManagement />} />
            <Route path="/sessions" element={<ParkingSessions />} />
            <Route path="/devices" element={<Devices />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/activity" element={<ActivityLogs />} />
            <Route path="/demo" element={<DemoMode />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <Router>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/*" element={<ProtectedLayout />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </Router>
  );
};

export default App;
