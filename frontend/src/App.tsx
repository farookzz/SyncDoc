import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/AppLayout";
import DocumentBrowser from "./pages/DocumentBrowser";
import EditorPlaceholder from "./pages/EditorPlaceholder";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/documents" element={<DocumentBrowser />} />
          <Route path="/documents/:id" element={<EditorPlaceholder />} />
        </Route>
        <Route path="*" element={<Navigate to="/documents" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;