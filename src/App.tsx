import "./App.css";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import LandingPage from "./features/registration/pages/LandingPage";
import PatternDemoPage from "./features/registration/pages/PatternDemoPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/pattern-1"
          element={<PatternDemoPage pattern="sequential-global" />}
        />
        <Route
          path="/pattern-2"
          element={<PatternDemoPage pattern="parallel-global" />}
        />
        <Route
          path="/pattern-3"
          element={<PatternDemoPage pattern="parallel-local" />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
