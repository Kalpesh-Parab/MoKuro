import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import MainLayout from './components/layout/MainLayout';
import LoginPage from './pages/LoginPage';
import PosPage from './pages/PosPage';
import InventoryPage from './pages/InventoryPage';
import InvoicesPage from './pages/InvoicesPage';
import MenuPage from './pages/MenuPage';
import DashboardPage from './pages/DashboardPage';
import CustomersPage from './pages/CustomersPage';
import UsersPage from './pages/UsersPage';
import TablesPage from './pages/TablesPage';

function ProtectedRoute({ children, adminOnly = false }) {
  const { user } = useAuth();
  if (!user) return <Navigate to='/login' replace />;
  if (adminOnly && user.role !== 'owner') return <Navigate to='/' replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Routes>
            <Route path='/login' element={<LoginPage />} />
            <Route
              path='/'
              element={
                <ProtectedRoute>
                  <MainLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<PosPage />} />
              <Route path='tables' element={<TablesPage />} />
              <Route path='inventory' element={<InventoryPage />} />
              <Route
                path='invoices'
                element={
                  <ProtectedRoute adminOnly>
                    <InvoicesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path='menu'
                element={
                  <ProtectedRoute adminOnly>
                    <MenuPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path='dashboard'
                element={
                  <ProtectedRoute adminOnly>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path='customers'
                element={
                  <ProtectedRoute adminOnly>
                    <CustomersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path='users'
                element={
                  <ProtectedRoute adminOnly>
                    <UsersPage />
                  </ProtectedRoute>
                }
              />
            </Route>
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}
