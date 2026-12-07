import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { DashboardPage } from './pages/DashboardPage';
import { FormEditorPage } from './pages/FormEditorPage';
import { FormPreviewPage } from './pages/FormPreviewPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/forms/:id/edit" element={<FormEditorPage />} />
        <Route path="/forms/:id/view" element={<FormPreviewPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
