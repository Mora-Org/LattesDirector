import { Routes, Route } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { HomePage } from './pages/HomePage';
import { ConfigPage } from './pages/ConfigPage';
import { DiffDashboard } from './pages/DiffDashboard';

function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="/config" element={<ConfigPage />} />
        <Route path="/diff" element={<DiffDashboard />} />
      </Route>
    </Routes>
  );
}

export default App;
