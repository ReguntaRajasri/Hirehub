import { Navigate, Route, Routes } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import Landing from '../pages/Landing.jsx';
import { Login, Register } from '../pages/AuthPages.jsx';
import Jobs from '../pages/Jobs.jsx';
import JobDetails from '../pages/JobDetails.jsx';
import CandidateDashboard from '../pages/CandidateDashboard.jsx';
import MyApplications from '../pages/MyApplications.jsx';
import RecruiterDashboard from '../pages/RecruiterDashboard.jsx';
import PostJob from '../pages/PostJob.jsx';
import ManageApplicants from '../pages/ManageApplicants.jsx';
import Profile from '../pages/Profile.jsx';
import AdminDashboard from '../pages/AdminDashboard.jsx';
import { EmptyState } from '../components/ui.jsx';
import { Link } from 'react-router-dom';

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/jobs" element={<Jobs />} />
        <Route path="/jobs/:id" element={<JobDetails />} />

        <Route element={<ProtectedRoute roles={['candidate']} />}>
          <Route path="/candidate" element={<CandidateDashboard />} />
          <Route path="/applications" element={<MyApplications />} />
        </Route>

        <Route element={<ProtectedRoute roles={['recruiter']} />}>
          <Route path="/recruiter" element={<RecruiterDashboard />} />
          <Route path="/recruiter/jobs/new" element={<PostJob />} />
          <Route path="/recruiter/jobs/:id/edit" element={<PostJob />} />
        </Route>

        <Route element={<ProtectedRoute roles={['recruiter', 'admin']} />}>
          <Route path="/recruiter/jobs/:id/applicants" element={<ManageApplicants />} />
        </Route>

        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route path="/admin" element={<AdminDashboard />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/profile" element={<Profile />} />
        </Route>

        <Route path="/home" element={<Navigate to="/" replace />} />
        <Route path="*" element={<EmptyState title="Page not found" hint="The page you are looking for does not exist." action={<Link className="btn btn-primary" to="/">Go home</Link>} />} />
      </Route>
    </Routes>
  );
}
