import { createBrowserRouter } from 'react-router-dom';
import Login from './pages/login';
import Dashboard from './pages/dashboard';
import Produtos from './pages/produtos';
import Relatorios from './pages/relatorios';
import { PrivateRoute } from './components/PrivateRoute';
import NaoEncontrada from './pages/nao-encontrada';

export const router = createBrowserRouter([
    {
        path: "/",
        element: <Login />, // Página inicial
    },
    {
        path: "/dashboard",
        element: (
            <PrivateRoute>
                <Dashboard />
            </PrivateRoute>
        ),
    },
    {
        path: "/produtos",
        element: (
            <PrivateRoute>
                <Produtos />
            </PrivateRoute>
        ),
    },
    {
        path: "*",
        element: <NaoEncontrada />,
    },
    {
        path: "/relatorios",
        element: (
            <PrivateRoute>
                <Relatorios />
            </PrivateRoute>
        ),
    }
]);