import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/AppLayout";
import RequireAuth from "./components/RequireAuth";
import AuthPage from "./pages/AuthPage";
import DocumentBrowser from "./pages/DocumentBrowser";
import DocumentPage from "./pages/DocumentPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<AuthPage />} />
        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route path="/documents" element={<DocumentBrowser />} />
            <Route path="/documents/:id" element={<DocumentPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/documents" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;