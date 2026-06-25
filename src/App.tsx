import { Routes, Route, Navigate } from "react-router-dom";
import SearchPage from "@/pages/SearchPage";
import "@/styles/directlayer.css";

export default function App() {
  return (
    <Routes>
      <Route path="/search" element={<SearchPage />} />
      <Route path="*" element={<Navigate to="/search" replace />} />
    </Routes>
  );
}
