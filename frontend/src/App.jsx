import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import { GuestRoute, ProtectedRoute } from "./components/ProtectedRoute.jsx";
import Body from "./pages/Body.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Home from "./pages/Home.jsx";
import Library from "./pages/Library.jsx";
import Login from "./pages/Login.jsx";
import Meals from "./pages/Meals.jsx";
import NotFound from "./pages/NotFound.jsx";
import Profile from "./pages/Profile.jsx";
import Register from "./pages/Register.jsx";
import Water from "./pages/Water.jsx";
import WorkoutDetail from "./pages/WorkoutDetail.jsx";
import Workouts from "./pages/Workouts.jsx";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="library" element={<Library />} />
        <Route element={<GuestRoute />}>
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="workouts" element={<Workouts />} />
          <Route path="workouts/:id" element={<WorkoutDetail />} />
          <Route path="meals" element={<Meals />} />
          <Route path="water" element={<Water />} />
          <Route path="body" element={<Body />} />
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
