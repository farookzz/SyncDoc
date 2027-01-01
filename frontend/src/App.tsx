
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/AppLayout";
import DocumentBrowser from "./pages/DocumentBrowser";
import DocumentPage from "./pages/DocumentPage";
import LoginPage from "./pages/LoginPage";
import { getToken } from "./services/api";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          element={
            getToken() ? (
              <AppLayout />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        >
          <Route path="/documents" element={<DocumentBrowser />} />
          <Route path="/documents/:id" element={<DocumentPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/documents" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
