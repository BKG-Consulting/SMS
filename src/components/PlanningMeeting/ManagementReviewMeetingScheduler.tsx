import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { X, Plus, Users } from 'lucide-react';

interface User {
  id: string;
  label: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  roles?: string[];
  department?: { name: string };
  primaryDepartment?: { name: string };
}

interface ManagementReviewMeetingSchedulerProps {
  allUsers: User[];
  usersLoading: boolean;
  inviteeIds: string[];
  setInviteeIds: (ids: string[]) => void;
  venue: string;
  setVenue: (venue: string) => void;
  agendas: string[];
  setAgendas: (agendas: string[]) => void;
}

const DEFAULT_MR_AGENDAS = [
  "Results of audit",
  "Customer feedback",
  "Process performance and product conformity",
  "Status of preventive and corrective action",
  "Follow up actions from previous management review meetings",
  "Changes that could affect the quality management system",
  "Recommendations for improvement",
  "Any other business"
];

const ManagementReviewMeetingScheduler: React.FC<ManagementReviewMeetingSchedulerProps> = ({
  allUsers,
  usersLoading,
  inviteeIds,
  setInviteeIds,
  venue,
  setVenue,
  agendas,
  setAgendas,
}) => {
  // Prefill agendas if empty
  React.useEffect(() => {
    if ((!agendas || agendas.length === 0 || agendas.every(a => !a.trim())) && setAgendas) {
      setAgendas(DEFAULT_MR_AGENDAS);
    }
    // eslint-disable-next-line
  }, []);

  // Handlers
  const handleInviteeToggle = (id: string) => {
    if (inviteeIds.includes(id)) {
      setInviteeIds(inviteeIds.filter(i => i !== id));
    } else {
      setInviteeIds([...inviteeIds, id]);
    }
  };

  const handleAgendaChange = (idx: number, value: string) => {
    const newAgendas = [...agendas];
    newAgendas[idx] = value;
    setAgendas(newAgendas);
  };

  const handleAddAgenda = () => {
    setAgendas([...agendas, '']);
  };

  const handleRemoveAgenda = (idx: number) => {
    if (agendas.length === 1) return; // At least one required
    setAgendas(agendas.filter((_, i) => i !== idx));
  };

  // Invitee popover state
  const [inviteeOpen, setInviteeOpen] = React.useState(false);
  const [userSearch, setUserSearch] = React.useState('');
  const filteredUsers = userSearch
    ? allUsers.filter(u => {
        const name = (u.firstName && u.lastName) ? `${u.firstName} ${u.lastName}` : (u.label || u.email || '');
        return name.toLowerCase().includes(userSearch.toLowerCase());
      })
    : allUsers;

  // Responsive popover close on outside click
  React.useEffect(() => {
    if (!inviteeOpen) return;
    function handle(e: MouseEvent) {
      if (!(e.target as HTMLElement).closest('.invitee-popover')) setInviteeOpen(false);
    }
    window.addEventListener('mousedown', handle);
    return () => window.removeEventListener('mousedown', handle);
  }, [inviteeOpen]);

  return (
    <div className="rounded-lg border bg-white shadow-sm p-2 md:p-4 space-y-3 md:space-y-4 max-w-full w-full">
      {/* Invitees - compact popover */}
      <div className="w-full">
        <Label className="text-[#00A79D] font-semibold mb-1 block">Invitees</Label>
        <div className="relative w-full max-w-full">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="flex items-center gap-2 min-w-[120px] max-w-full truncate"
            onClick={() => setInviteeOpen(v => !v)}
            aria-haspopup="listbox"
            aria-expanded={inviteeOpen}
            aria-controls="invitee-popover-list"
          >
            <Users className="h-4 w-4 text-[#00A79D]" />
            {inviteeIds.length > 0
              ? `${inviteeIds.length} selected`
              : 'Select invitees'}
          </Button>
          {inviteeOpen && (
            <div
              className="invitee-popover absolute z-20 mt-2 w-64 max-h-56 overflow-y-auto bg-white border rounded-lg shadow-lg p-2"
              tabIndex={-1}
              id="invitee-popover-list"
              aria-label="Invitee selector"
              style={{ right: 0, left: 'auto' }}
            >
              <Input
                placeholder="Search users..."
                value={userSearch}
                onChange={e => setUserSearch(e.target.value)}
                className="mb-2 max-w-full"
                autoFocus
                aria-label="Search users"
              />
              {usersLoading ? (
                <div className="text-gray-500 text-sm">Loading users...</div>
              ) : filteredUsers.length === 0 ? (
                <div className="text-gray-400 text-sm">No users found.</div>
              ) : (
                filteredUsers.map(user => (
                  <label key={user.id} className="flex items-center gap-2 py-1 px-2 rounded hover:bg-[#e6f7f6] cursor-pointer w-full">
                    <input
                      type="checkbox"
                      checked={inviteeIds.includes(user.id)}
                      onChange={() => handleInviteeToggle(user.id)}
                      className="accent-[#00A79D]"
                      aria-checked={inviteeIds.includes(user.id)}
                      aria-label={user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.label}
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="text-gray-800 text-sm truncate font-medium" title={user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.label}>
                        {user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.label}
                      </span>
                      <span className="text-xs text-gray-500 truncate flex flex-wrap gap-1">
                        {user.roles && Array.isArray(user.roles) && user.roles.length > 0 && (
                          <span className="inline-flex gap-1 flex-wrap">
                            {user.roles.map((role: string, idx: number) => (
                              <span key={idx} className="bg-[#00A79D]/10 text-[#00A79D] rounded px-1 py-0.5 mr-1">{role}</span>
                            ))}
                          </span>
                        )}
                        {(user.primaryDepartment?.name || user.department?.name) && (
                          <span className="ml-1 text-[#EF8201]">{user.primaryDepartment?.name || user.department?.name}</span>
                        )}
                      </span>
                    </div>
                  </label>
                ))
              )}
              <div className="flex justify-end mt-2">
                <Button size="sm" variant="outline" onClick={() => setInviteeOpen(false)}>
                  Done
                </Button>
              </div>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-1 mt-1 max-w-full overflow-x-auto">
          {inviteeIds.map(id => {
            const user = allUsers.find(u => u.id === id);
            if (!user) return null;
            return (
              <span key={id} className="inline-flex items-center bg-[#00A79D]/10 text-[#00A79D] rounded-full px-2 py-0.5 text-xs mr-1 mb-1 max-w-[180px] truncate" title={user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.label}>
                {user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.label}
                {(user.primaryDepartment?.name || user.department?.name) && (
                  <span className="ml-1 text-[#EF8201]">({user.primaryDepartment?.name || user.department?.name})</span>
                )}
                <button
                  type="button"
                  className="ml-1 text-[#00A79D] hover:text-red-500 focus:outline-none"
                  onClick={() => handleInviteeToggle(id)}
                  aria-label={`Remove ${user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.label}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            );
          })}
        </div>
      </div>
      {/* Venue */}
      <div className="w-full">
        <Label htmlFor="venue" className="text-[#00A79D] font-semibold mb-1 block">Venue</Label>
        <Input
          id="venue"
          placeholder="Enter meeting venue (required)"
          value={venue}
          onChange={e => setVenue(e.target.value)}
          className="max-w-xs w-full"
          required
        />
      </div>
      {/* Agendas - horizontal scrollable row */}
      <div className="w-full">
        <Label className="text-[#00A79D] font-semibold mb-1 block">Agendas</Label>
        <div className="flex items-center gap-2 overflow-x-auto pb-2 hide-scrollbar min-w-0" style={{ WebkitOverflowScrolling: 'touch' }}>
          {agendas.map((agenda, idx) => (
            <div key={idx} className="flex items-center bg-[#00A79D]/10 rounded-full px-3 py-1 mr-2 min-w-[140px] max-w-[220px] w-full">
              <Input
                value={agenda}
                onChange={e => handleAgendaChange(idx, e.target.value)}
                className="bg-transparent border-none text-[#00A79D] text-sm px-0 py-0 focus:ring-0 focus:border-none w-full min-w-0 truncate"
                placeholder={`Agenda #${idx + 1}`}
                required
                style={{ minWidth: 80 }}
                aria-label={`Agenda ${idx + 1}`}
              />
              {agendas.length > 1 && (
                <button
                  type="button"
                  className="ml-1 text-[#00A79D] hover:text-red-500 focus:outline-none"
                  onClick={() => handleRemoveAgenda(idx)}
                  aria-label="Remove agenda"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={handleAddAgenda}
            className="text-[#00A79D] border-[#00A79D] hover:bg-[#00A79D]/10 min-w-[36px]"
            aria-label="Add agenda"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <div className="text-xs text-gray-500 mt-1">Edit, remove, or add agenda items. Scroll horizontally to see more.</div>
      </div>
      <style jsx>{`
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
};

export default ManagementReviewMeetingScheduler; 