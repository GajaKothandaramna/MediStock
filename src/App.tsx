import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Dashboard from "./pages/Dashboard";
import SalesAnalytics from "./pages/SalesAnalytics";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ProtectedRoute from "./components/ProtectedRoute";
import Insights from "./pages/Insights";
import UserDashboard from "./pages/UserDashboard";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Dashboard_card from "./pages/Dashboard_card";

import MediStockDashboard_merge_change from "./pages/MediStockDashboard";
import MediStockDashboard from "./pages/MediStockDashboard";
import MediStockDashboard_SeasonalAI from "./pages/MediStockDashboard_SeasonalAI";
import ErrorBoundary from "./components/ErrorBoundary";
import MediStockDashboard_old from "./pages/MediStockDashboard_old";



function App() {

  return (
    <BrowserRouter>
     <Routes>
  
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route  path="/dashboard"   element={
              <ProtectedRoute>
                <ErrorBoundary>
                <MediStockDashboard_old/>
                {/* <Dashboard_card/>  */}
                  {/* <MediStockDashboard_SeasonalAI/>  */}
                  </ErrorBoundary>
              </ProtectedRoute>
            } />
        <Route path="/analytics" element={<SalesAnalytics />} />
        <Route path="/insights" element={<Insights />} />
        <Route path="/user-dashboard" element={<UserDashboard />} />

        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="*" element={<Navigate to="/dashboard" />} />
      </Routes>
       
 
    </BrowserRouter>
  );
}

export default App;
