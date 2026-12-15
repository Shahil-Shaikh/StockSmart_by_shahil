import { Navigate, Route, Routes } from 'react-router-dom';
import { Package, ArrowLeftRight, BarChart3 } from 'lucide-react';
import { GuestRoute, ProtectedRoute } from './components/RouteGuards.jsx';
import AppLayout from './components/AppLayout.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import { Settings, placeholder } from './pages/Placeholder.jsx';

const Products = placeholder(Package, 'Products', 'Add, edit and search your products, filter by category and see what is running low.');
const Movements = placeholder(ArrowLeftRight, 'Stock Movements', 'Record stock in, sales and adjustments, and see each product’s history.');
const Sales = placeholder(BarChart3, 'Sales Reports', 'Date-wise sales with taxable value, GST and profit.');

export default function App() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/products" element={<Products />} />
          <Route path="/movements" element={<Movements />} />
          <Route path="/sales" element={<Sales />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
