import React, { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { workspacesApi, Workspace } from "../lib/api";
import { toast } from "sonner";
import { 
  IconLayoutDashboard, 
  IconUsers, 
  IconSettings, 
  IconSpeakerphone, 
  IconLogout, 
  IconBuilding, 
  IconPlus, 
  IconLock 
} from "@tabler/icons-react";

interface DashboardLayoutProps {
  children: React.ReactNode;
  activeWorkspace: Workspace | null;
  setActiveWorkspace: (ws: Workspace | null) => void;
  workspaces: Workspace[];
  setWorkspaces: (ws: Workspace[]) => void;
  loading: boolean;
}

export default function DashboardLayout({ 
  children, 
  activeWorkspace, 
  setActiveWorkspace, 
  workspaces, 
  setWorkspaces,
  loading 
}: DashboardLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  
  const user = JSON.parse(
    localStorage.getItem("user") ?? sessionStorage.getItem("user") ?? "null"
  );

  function handleLogout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("access_token");
    sessionStorage.removeItem("refresh_token");
    sessionStorage.removeItem("user");
    toast.success("Signed out successfully");
    navigate("/signin");
  }

  const roleLabels = {
    owner: { text: "Owner (Admin)", color: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900/50" },
    editor: { text: "Editor", color: "bg-teal-100 text-teal-800 dark:bg-teal-950/50 dark:text-teal-400 border border-teal-200 dark:border-teal-900/50" },
    viewer: { text: "Viewer", color: "bg-slate-100 text-slate-800 dark:bg-slate-800/50 dark:text-slate-400 border border-slate-200 dark:border-slate-700/50" },
  };

  const currentRole = activeWorkspace?.role ?? "viewer";
  const badgeInfo = roleLabels[currentRole];

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Sidebar */}
      <aside className="w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between">
        <div>
          {/* Brand Logo / Header */}
          <div className="h-16 flex items-center px-6 border-b border-slate-100 dark:border-slate-800/60">
            <span className="text-lg font-bold bg-gradient-to-r from-brand-600 to-indigo-500 bg-clip-text text-transparent">
              CampaignPlanner
            </span>
          </div>

          {/* Workspace Selection & Info */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800/60">
            {loading ? (
              <div className="h-10 bg-slate-100 dark:bg-slate-800 animate-pulse rounded-lg" />
            ) : activeWorkspace ? (
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <IconBuilding size={18} className="text-slate-400" />
                  <span className="font-semibold text-sm truncate">{activeWorkspace.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${badgeInfo.color}`}>
                    {badgeInfo.text}
                  </span>
                  {workspaces.length > 1 && (
                    <select
                      value={activeWorkspace.id}
                      onChange={(e) => {
                        const next = workspaces.find((w) => w.id === e.target.value);
                        if (next) setActiveWorkspace(next);
                      }}
                      className="text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded px-1 py-0.5 outline-none cursor-pointer"
                    >
                      {workspaces.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            ) : (
              <Link
                to="/onboarding"
                className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold bg-brand-50 hover:bg-brand-100 dark:bg-brand-950/20 dark:hover:bg-brand-950/40 text-brand-600 dark:text-brand-400 rounded-lg transition"
              >
                <IconPlus size={14} /> Create Workspace
              </Link>
            )}
          </div>

          {/* Sidebar Navigation */}
          <nav className="p-4 space-y-1">
            <Link
              to="/dashboard"
              className={`flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition ${
                location.pathname === "/dashboard"
                  ? "bg-brand-50 dark:bg-brand-950/20 text-brand-600 dark:text-brand-400"
                  : "text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/40"
              }`}
            >
              <IconLayoutDashboard size={18} />
              <span>Overview</span>
            </Link>
            <Link
              to="/campaigns"
              className={`flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition ${
                location.pathname === "/campaigns"
                  ? "bg-brand-50 dark:bg-brand-950/20 text-brand-600 dark:text-brand-400"
                  : "text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/40"
              }`}
            >
              <IconSpeakerphone size={18} />
              <span>Campaigns</span>
            </Link>
            <Link
              to="/members"
              className={`flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition ${
                location.pathname === "/members"
                  ? "bg-brand-50 dark:bg-brand-950/20 text-brand-600 dark:text-brand-400"
                  : "text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/40"
              }`}
            >
              <IconUsers size={18} />
              <span>Team Members</span>
              {currentRole === "viewer" && <IconLock size={12} className="ml-auto text-slate-400" />}
            </Link>
            <Link
              to="/settings"
              className={`flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition ${
                location.pathname === "/settings"
                  ? "bg-brand-50 dark:bg-brand-950/20 text-brand-600 dark:text-brand-400"
                  : "text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/40"
              }`}
            >
              <IconSettings size={18} />
              <span>Settings</span>
            </Link>
          </nav>
        </div>

        {/* User Info & Logout */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold truncate text-slate-800 dark:text-slate-200">
              {user?.full_name ?? "Member Profile"}
            </p>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
              {user?.email}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition"
            title="Sign Out"
          >
            <IconLogout size={18} />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between px-8">
          <div>
            <h2 className="font-semibold text-lg text-slate-800 dark:text-slate-200">
              Workspace Dashboard
            </h2>
          </div>
          <div className="flex items-center gap-4">
            {currentRole !== "viewer" ? (
              <button 
                className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold py-2 px-4 rounded-lg transition shadow-sm"
                onClick={() => toast.info("Campaign creation is Phase 5 (Gemini integration)")}
              >
                <IconPlus size={16} /> Create Campaign
              </button>
            ) : (
              <button 
                disabled 
                className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 text-xs font-semibold py-2 px-4 rounded-lg cursor-not-allowed border border-slate-200 dark:border-slate-700/50"
                title="Only owners or editors can create campaigns"
              >
                <IconLock size={14} /> Create Campaign
              </button>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
