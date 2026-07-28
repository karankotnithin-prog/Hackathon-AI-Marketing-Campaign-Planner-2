import { useState } from "react";
import { Workspace } from "../lib/api";
import { toast } from "sonner";
import { IconPlus, IconUser, IconTrash, IconLock } from "@tabler/icons-react";

interface MembersProps {
  activeWorkspace: Workspace | null;
}

interface Member {
  email: string;
  role: "owner" | "editor" | "viewer";
  joined: boolean;
}

export default function Members({ activeWorkspace }: MembersProps) {
  const [members, setMembers] = useState<Member[]>([
    { email: "owner@company.com", role: "owner", joined: true },
    { email: "editor@company.com", role: "editor", joined: true },
    { email: "client-viewer@company.com", role: "viewer", joined: false },
  ]);
  
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<"editor" | "viewer">("editor");

  const currentRole = activeWorkspace?.role ?? "viewer";
  const canManage = currentRole === "owner";

  function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!canManage) {
      toast.error("Only workspace owners can invite members.");
      return;
    }
    if (!newEmail) return;
    
    // Add to state
    setMembers([...members, { email: newEmail, role: newRole, joined: false }]);
    toast.success(`Invitation sent to ${newEmail}`);
    setNewEmail("");
  }

  function handleRemove(email: string) {
    if (!canManage) {
      toast.error("Only workspace owners can remove members.");
      return;
    }
    setMembers(members.filter((m) => m.email !== email));
    toast.success(`Removed ${email}`);
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200">Team Members</h3>
        <p className="text-sm text-slate-500 mt-1">
          Manage access to this workspace. Current active role: <span className="font-semibold text-brand-600 dark:text-brand-400">{currentRole}</span>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Roster list */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm space-y-4">
          <h4 className="font-semibold text-sm text-slate-500">Roster</h4>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {members.map((member) => (
              <div key={member.email} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400">
                    <IconUser size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-medium truncate max-w-[200px] sm:max-w-xs">{member.email}</p>
                    <span className="text-[10px] text-slate-400 capitalize">{member.role}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-[10px] font-medium px-2 py-0.5 rounded ${
                    member.joined 
                      ? "bg-green-50 text-green-700 dark:bg-green-950/20 dark:text-green-400" 
                      : "bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400"
                  }`}>
                    {member.joined ? "Joined" : "Pending Invitation"}
                  </span>
                  {canManage && member.role !== "owner" && (
                    <button
                      onClick={() => handleRemove(member.email)}
                      className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition"
                      title="Remove Member"
                    >
                      <IconTrash size={16} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Invite Member form - restricted to owner only */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm relative overflow-hidden">
          {!canManage && (
            <div className="absolute inset-0 bg-slate-50/80 dark:bg-slate-950/80 backdrop-blur-[1px] flex flex-col items-center justify-center p-6 text-center z-10">
              <IconLock size={32} className="text-slate-400 mb-2" />
              <p className="font-semibold text-sm">Owner Permission Required</p>
              <p className="text-xs text-slate-400 mt-1 max-w-[200px]">
                Only workspace owners can invite or configure team member access settings.
              </p>
            </div>
          )}

          <h4 className="font-semibold text-sm text-slate-800 dark:text-slate-200 mb-4">Invite Member</h4>
          <form onSubmit={handleInvite} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="collaborator@company.com"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-950 outline-none transition focus:ring-2 focus:ring-brand-200"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Workspace Role</label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as any)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-950 outline-none transition focus:ring-2 focus:ring-brand-200"
              >
                <option value="editor">Editor (Can create & edit campaigns)</option>
                <option value="viewer">Viewer (Read-only access)</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold py-2.5 px-4 rounded-lg transition shadow-sm"
            >
              <IconPlus size={16} /> Send Invitation
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
