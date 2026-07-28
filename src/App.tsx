import { BrowserRouter, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Toaster } from "sonner";
import SignUp from "./pages/SignUp";
import SignIn from "./pages/SignIn";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Onboarding from "./pages/Onboarding";
import Dashboard from "./pages/Dashboard";
import Members from "./pages/Members";
import Campaigns from "./pages/Campaigns";
import CampaignDetail from "./pages/CampaignDetail";
import BrandSettings from "./pages/BrandSettings";
import DashboardLayout from "./components/DashboardLayout";
import { workspacesApi, Workspace } from "./lib/api";

interface RouteGateProps {
  children: (props: {
    activeWorkspace: Workspace | null;
    setActiveWorkspace: (w: Workspace | null) => void;
    workspaces: Workspace[];
    setWorkspaces: (w: Workspace[]) => void;
    loading: boolean;
  }) => React.ReactNode;
}

function RouteGate({ children }: RouteGateProps) {
  const navigate = useNavigate();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspace, setActiveWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem("access_token") ?? sessionStorage.getItem("access_token");

  useEffect(() => {
    if (!token) {
      navigate("/signin");
      return;
    }

    async function loadWorkspaces() {
      try {
        const list = await workspacesApi.list();
        setWorkspaces(list);
        if (list.length === 0) {
          navigate("/onboarding");
        } else {
          setActiveWorkspace(list[0]);
        }
      } catch (err) {
        localStorage.removeItem("access_token");
        sessionStorage.removeItem("access_token");
        navigate("/signin");
      } finally {
        setLoading(false);
      }
    }

    loadWorkspaces();
  }, [token, navigate]);

  if (!token) return null;

  return (
    <>
      {children({
        activeWorkspace,
        setActiveWorkspace,
        workspaces,
        setWorkspaces,
        loading,
      })}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster richColors position="top-center" />
      <Routes>
        <Route path="/" element={<Navigate to="/signin" replace />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/signin" element={<SignIn />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/onboarding" element={<Onboarding />} />
        
        <Route
          path="/dashboard"
          element={
            <RouteGate>
              {(props) => (
                <DashboardLayout {...props}>
                  <Dashboard activeWorkspace={props.activeWorkspace} />
                </DashboardLayout>
              )}
            </RouteGate>
          }
        />
        
        <Route
          path="/campaigns"
          element={
            <RouteGate>
              {(props) => (
                <DashboardLayout {...props}>
                  <Campaigns activeWorkspace={props.activeWorkspace} />
                </DashboardLayout>
              )}
            </RouteGate>
          }
        />

        <Route
          path="/campaigns/:id"
          element={
            <RouteGate>
              {(props) => (
                <DashboardLayout {...props}>
                  <CampaignDetail />
                </DashboardLayout>
              )}
            </RouteGate>
          }
        />

        <Route
          path="/members"
          element={
            <RouteGate>
              {(props) => (
                <DashboardLayout {...props}>
                  <Members activeWorkspace={props.activeWorkspace} />
                </DashboardLayout>
              )}
            </RouteGate>
          }
        />

        <Route
          path="/settings"
          element={
            <RouteGate>
              {(props) => (
                <DashboardLayout {...props}>
                  <BrandSettings 
                    activeWorkspace={props.activeWorkspace} 
                    setActiveWorkspace={props.setActiveWorkspace}
                    workspaces={props.workspaces}
                    setWorkspaces={props.setWorkspaces}
                  />
                </DashboardLayout>
              )}
            </RouteGate>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
