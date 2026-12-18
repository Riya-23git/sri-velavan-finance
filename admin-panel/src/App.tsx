import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { Layout } from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Enquiries from './pages/Enquiries';
import EnquiryDetail from './pages/EnquiryDetail';
import Rates from './pages/Rates';
import AutoSettings from './pages/AutoSettings';
import GoldSettings from './pages/GoldSettings';
import Branches from './pages/Branches';
import { CustomerDetail, Customers } from './pages/Customers';
import Content from './pages/Content';
import Users from './pages/Users';
import Audit from './pages/Audit';
import Account from './pages/Account';

const router = createBrowserRouter([
  { path: '/login', element: <Login /> },
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Dashboard /> },
      { path: '/enquiries', element: <Enquiries /> },
      { path: '/enquiries/:id', element: <EnquiryDetail /> },
      { path: '/rates', element: <Rates /> },
      { path: '/auto-settings', element: <AutoSettings /> },
      { path: '/gold-settings', element: <GoldSettings /> },
      { path: '/branches', element: <Branches /> },
      { path: '/customers', element: <Customers /> },
      { path: '/customers/:id', element: <CustomerDetail /> },
      { path: '/content', element: <Content /> },
      { path: '/users', element: <Users /> },
      { path: '/audit', element: <Audit /> },
      { path: '/account', element: <Account /> },
      { path: '*', element: <p className="py-20 text-center text-slate-500">Page not found.</p> },
    ],
  },
], { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' });

export default function App() { return <RouterProvider router={router} />; }
