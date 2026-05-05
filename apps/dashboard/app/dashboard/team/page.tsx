'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { RefreshCw } from 'lucide-react'
import {
  cancelInvite,
  createInviteLink,
  listPendingInvites,
  listTeamMembers,
  resendInviteLink,
  setMembershipActive,
} from '@vinie/api'
import { buildSeatSummary } from '@vinie/logic'
import type { PendingInvite, Role, TeamMember } from '@vinie/types'
import { useAuth } from '@/context/AuthContext'
import { getFirebaseDb, getFirebaseFunctions } from '@/lib/firebase'
import PageHeader from '@/components/PageHeader'

type MemberFilter = 'all' | 'active' | 'inactive'

function formatInviteDate(date: Date | null) {
  return date ? date.toLocaleDateString() : 'Unknown'
}

export default function TeamPage() {
  const { accessBundle, currentDealershipId, user } = useAuth()
  const [members, setMembers] = useState<TeamMember[]>([])
  const [pendingInvites, setPendingInvites] = useState<PendingInvite[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [statusTone, setStatusTone] = useState<'success' | 'error'>('success')
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<Role>('salesperson')
  const [searchText, setSearchText] = useState('')
  const [memberFilter, setMemberFilter] = useState<MemberFilter>('all')

  const seatSummary = useMemo(() => {
    if (!accessBundle?.dealership) return null
    return buildSeatSummary(accessBundle.dealership, members, pendingInvites)
  }, [accessBundle?.dealership, members, pendingInvites])

  const filteredMembers = useMemo(() => {
    const query = searchText.trim().toLowerCase()

    return members.filter((member) => {
      if (memberFilter === 'active' && !member.isActive) return false
      if (memberFilter === 'inactive' && member.isActive) return false
      if (!query) return true

      return (
        member.name.toLowerCase().includes(query) ||
        member.email.toLowerCase().includes(query) ||
        member.role.toLowerCase().includes(query)
      )
    })
  }, [memberFilter, members, searchText])

  async function loadTeamData() {
    if (!currentDealershipId) {
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const [memberRows, inviteRows] = await Promise.all([
        listTeamMembers(getFirebaseDb(), currentDealershipId),
        listPendingInvites(getFirebaseDb(), currentDealershipId),
      ])
      setMembers(memberRows)
      setPendingInvites(inviteRows)
    } catch (error) {
      setStatusTone('error')
      setStatusMessage(error instanceof Error ? error.message : 'Failed to load team access.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadTeamData()
  }, [currentDealershipId])

  async function handleInvite(event: FormEvent) {
    event.preventDefault()

    if (!inviteEmail.trim()) {
      setStatusTone('error')
      setStatusMessage('Enter a salesperson or admin email before sending an invite.')
      return
    }

    setSubmitting(true)
    setStatusMessage(null)

    try {
      const invite = await createInviteLink(getFirebaseFunctions(), inviteEmail, inviteRole)
      setInviteEmail('')
      setInviteRole('salesperson')
      setStatusTone('success')
      setStatusMessage(`Invite created for ${inviteEmail.trim()}. Share code ${invite.code} until email delivery is wired.`)
      await loadTeamData()
    } catch (error) {
      setStatusTone('error')
      setStatusMessage(error instanceof Error ? error.message : 'Unable to create invite.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleToggleMember(member: TeamMember) {
    if (member.userId === user?.uid) {
      setStatusTone('error')
      setStatusMessage('You cannot change your own access from this screen.')
      return
    }

    const nextActive = !member.isActive
    const confirmed = window.confirm(
      `Are you sure you want to ${nextActive ? 'activate' : 'deactivate'} ${member.name}?`,
    )

    if (!confirmed) return

    try {
      await setMembershipActive(getFirebaseFunctions(), member.membershipId, nextActive)
      setStatusTone('success')
      setStatusMessage(`${member.name} was ${nextActive ? 'activated' : 'deactivated'}.`)
      await loadTeamData()
    } catch (error) {
      setStatusTone('error')
      setStatusMessage(error instanceof Error ? error.message : 'Could not update this user.')
    }
  }

  async function handleResendInvite(invite: PendingInvite) {
    try {
      const refreshedInvite = await resendInviteLink(getFirebaseFunctions(), invite.id)
      setStatusTone('success')
      setStatusMessage(`Invite refreshed for ${invite.email}. New code: ${refreshedInvite.code}.`)
      await loadTeamData()
    } catch (error) {
      setStatusTone('error')
      setStatusMessage(error instanceof Error ? error.message : 'Could not resend invite.')
    }
  }

  async function handleCancelInvite(invite: PendingInvite) {
    const confirmed = window.confirm(`Cancel the pending invite for ${invite.email}?`)
    if (!confirmed) return

    try {
      await cancelInvite(getFirebaseDb(), invite.id)
      setStatusTone('success')
      setStatusMessage(`Canceled invite for ${invite.email}.`)
      await loadTeamData()
    } catch (error) {
      setStatusTone('error')
      setStatusMessage(error instanceof Error ? error.message : 'Could not cancel invite.')
    }
  }

  return (
    <div>
      <PageHeader
        title="Team Access"
        right={
          <button
            type="button"
            onClick={() => void loadTeamData()}
            className="flex h-9 w-9 items-center justify-center rounded-full"
            aria-label="Refresh team access"
          >
            <RefreshCw size={18} color="var(--text-secondary)" />
          </button>
        }
      />

      <div className="space-y-4 px-4 pt-5 pb-8">
        <div
          className="rounded-[var(--radius-card)] border bg-(--card) p-4"
          style={{ borderColor: 'var(--border)', boxShadow: 'var(--card-shadow)' }}
        >
          <h2 className="text-[20px] font-bold text-(--text-primary)">Dealership Team</h2>
          <p className="mt-1 text-[14px] leading-6 text-(--text-secondary)">
            Invite salespeople, resend magic links when devices are lost, and control who still has access.
          </p>

          {seatSummary ? (
            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                <p className="text-[12px] text-(--text-secondary)">Seats Included</p>
                <p className="mt-1 text-[18px] font-semibold text-(--text-primary)">
                  {seatSummary.seatLimit == null ? 'Unlimited' : seatSummary.seatLimit}
                </p>
              </div>
              <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                <p className="text-[12px] text-(--text-secondary)">Allocated</p>
                <p className="mt-1 text-[18px] font-semibold text-(--text-primary)">
                  {seatSummary.allocatedSeats}
                </p>
              </div>
              <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                <p className="text-[12px] text-(--text-secondary)">Left</p>
                <p className="mt-1 text-[18px] font-semibold text-(--text-primary)">
                  {seatSummary.remainingSeats == null ? 'Unlimited' : seatSummary.remainingSeats}
                </p>
              </div>
            </div>
          ) : null}

          <form onSubmit={handleInvite} className="mt-4 space-y-3">
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-(--text-secondary)">Invite Email</label>
              <input
                type="email"
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
                placeholder="salesperson@dealer.com"
                required
                className="h-12 w-full rounded-xl border border-(--border) bg-(--bg) px-4 text-[15px] text-(--text-primary) outline-none transition-colors placeholder:text-(--text-secondary) focus:border-(--purple)"
              />
            </div>

            <div>
              <p className="mb-2 text-[13px] font-medium text-(--text-secondary)">Invite Role</p>
              <div className="grid grid-cols-2 gap-2">
                {(['salesperson', 'admin'] as Role[]).map((roleOption) => {
                  const active = inviteRole === roleOption
                  return (
                    <button
                      key={roleOption}
                      type="button"
                      onClick={() => setInviteRole(roleOption)}
                      className="h-11 rounded-xl border text-[14px] font-semibold transition-colors"
                      style={{
                        borderColor: active ? 'var(--purple)' : 'var(--border)',
                        backgroundColor: active ? 'rgba(103,82,232,0.10)' : 'transparent',
                        color: active ? 'var(--purple)' : 'var(--text-primary)',
                      }}
                    >
                      {roleOption === 'salesperson' ? 'Salesperson' : 'Admin'}
                    </button>
                  )
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="h-11 w-full rounded-xl text-[14px] font-semibold text-white disabled:opacity-60"
              style={{ backgroundColor: 'var(--purple)' }}
            >
              {submitting ? 'Creating Invite…' : 'Create Invite Code'}
            </button>
          </form>
        </div>

        {statusMessage ? (
          <div
            className="rounded-[var(--radius-card)] border px-4 py-3"
            style={{
              borderColor: statusTone === 'success' ? '#34C759' : '#FF3B30',
              backgroundColor: statusTone === 'success' ? 'rgba(52,199,89,0.08)' : 'rgba(255,59,48,0.08)',
            }}
          >
            <p
              className="text-[13px] font-medium"
              style={{ color: statusTone === 'success' ? '#1F8F48' : '#C62828' }}
            >
              {statusMessage}
            </p>
          </div>
        ) : null}

        <div
          className="rounded-[var(--radius-card)] border bg-(--card) p-4"
          style={{ borderColor: 'var(--border)', boxShadow: 'var(--card-shadow)' }}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-[18px] font-bold text-(--text-primary)">Pending Invites</h3>
              <p className="mt-1 text-[13px] text-(--text-secondary)">
                Re-send an invite if a rep loses the original device.
              </p>
            </div>
            <span className="text-[13px] font-medium text-(--text-secondary)">
              {pendingInvites.length}
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {loading ? (
              <p className="text-[14px] text-(--text-secondary)">Loading invites…</p>
            ) : pendingInvites.length === 0 ? (
              <p className="text-[14px] text-(--text-secondary)">No pending invites right now.</p>
            ) : (
              pendingInvites.map((invite) => (
                <div
                  key={invite.id}
                  className="rounded-xl border p-3"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[15px] font-semibold text-(--text-primary)">{invite.email}</p>
                      <p className="mt-1 text-[13px] text-(--text-secondary)">
                        Role: {invite.role} • Expires: {formatInviteDate(invite.expiresAt)}
                      </p>
                      <p className="mt-1 text-[13px] font-medium text-(--text-primary)">
                        Code: {invite.code}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => void handleResendInvite(invite)}
                      className="h-10 rounded-xl border px-4 text-[13px] font-semibold text-(--text-primary)"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      Re-send
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCancelInvite(invite)}
                      className="h-10 rounded-xl border px-4 text-[13px] font-semibold"
                      style={{ borderColor: '#FF3B30', color: '#FF3B30' }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div
          className="rounded-[var(--radius-card)] border bg-(--card) p-4"
          style={{ borderColor: 'var(--border)', boxShadow: 'var(--card-shadow)' }}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-[18px] font-bold text-(--text-primary)">Current Members</h3>
              <p className="mt-1 text-[13px] text-(--text-secondary)">
                Search by name, email, or role, then activate or deactivate access.
              </p>
            </div>
            <span className="text-[13px] font-medium text-(--text-secondary)">
              {members.length}
            </span>
          </div>

          <div className="mt-4 space-y-3">
            <input
              type="search"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search team members"
              className="h-12 w-full rounded-xl border border-(--border) bg-(--bg) px-4 text-[15px] text-(--text-primary) outline-none transition-colors placeholder:text-(--text-secondary) focus:border-(--purple)"
            />

            <div className="grid grid-cols-3 gap-2">
              {(['all', 'active', 'inactive'] as MemberFilter[]).map((filterOption) => {
                const active = memberFilter === filterOption
                return (
                  <button
                    key={filterOption}
                    type="button"
                    onClick={() => setMemberFilter(filterOption)}
                    className="h-10 rounded-xl border text-[13px] font-semibold capitalize"
                    style={{
                      borderColor: active ? 'var(--purple)' : 'var(--border)',
                      backgroundColor: active ? 'rgba(103,82,232,0.10)' : 'transparent',
                      color: active ? 'var(--purple)' : 'var(--text-primary)',
                    }}
                  >
                    {filterOption}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {loading ? (
              <p className="text-[14px] text-(--text-secondary)">Loading members…</p>
            ) : filteredMembers.length === 0 ? (
              <p className="text-[14px] text-(--text-secondary)">No members match the current filters.</p>
            ) : (
              filteredMembers.map((member) => (
                <div
                  key={member.membershipId}
                  className="rounded-xl border p-3"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[15px] font-semibold text-(--text-primary)">{member.name}</p>
                      <p className="mt-1 text-[13px] text-(--text-secondary)">
                        {member.email} • {member.role}
                      </p>
                    </div>
                    <span
                      className="rounded-full px-3 py-1 text-[11px] font-semibold uppercase"
                      style={{
                        backgroundColor: member.isActive ? 'rgba(52,199,89,0.12)' : 'rgba(255,149,0,0.12)',
                        color: member.isActive ? '#1F8F48' : '#C77800',
                      }}
                    >
                      {member.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => void handleToggleMember(member)}
                      className="h-10 rounded-xl border px-4 text-[13px] font-semibold"
                      style={{
                        borderColor: member.isActive ? '#FF3B30' : 'var(--border)',
                        color: member.isActive ? '#FF3B30' : 'var(--text-primary)',
                      }}
                    >
                      {member.isActive ? 'Deactivate Access' : 'Reactivate Access'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
