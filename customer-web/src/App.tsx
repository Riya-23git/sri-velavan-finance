import { lazy } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import Home from './pages/Home';

const AutoFinance = lazy(() => import('./pages/AutoFinance'));
const GoldLoan = lazy(() => import('./pages/GoldLoan'));
const Calculator = lazy(() => import('./pages/Calculator'));
const Branches = lazy(() => import('./pages/Branches'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Policy = lazy(() => import('./pages/Policy'));
const NotFound = lazy(() => import('./pages/NotFound'));

const router = createBrowserRouter([{
  element: <Layout />,
  children: [
    { path: '/', element: <Home /> },
    { path: '/auto-finance', element: <AutoFinance /> },
    { path: '/gold-loan', element: <GoldLoan /> },
    { path: '/calculator', element: <Calculator /> },
    { path: '/branches', element: <Branches /> },
    { path: '/about', element: <About /> },
    { path: '/contact', element: <Contact /> },
    { path: '/login', element: <Login /> },
    { path: '/dashboard', element: <Dashboard /> },
    { path: '/policies/:kind', element: <Policy /> },
    { path: '*', element: <NotFound /> },
  ],
}]);

export default function App() { return <RouterProvider router={router} />; }
