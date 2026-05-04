'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { signOut, deleteUser } from 'firebase/auth'
import { ChevronRight } from 'lucide-react'
import { getFirebaseAuth } from '@/lib/firebase'
import { useTheme } from '@/context/ThemeContext'
import { getSearchRadius, setSearchRadius, type SearchRadius } from '@/lib/userPrefs'
import PageHeader from '@/components/PageHeader'
import SegmentedControl from '@/components/SegmentedControl'

type Theme = 'auto' | 'light' | 'dark'

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[11px] font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-secondary)' }}>
      {children}
    </p>
  )
}

function Divider() {
  return <div className="h-px mx-4" style={{ backgroundColor: 'var(--border)' }} />
}

export default function SettingsPage() {
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const [radius, setRadius] = useState<SearchRadius>('25')

  useEffect(() => {
    setRadius(getSearchRadius())
  }, [])

  function handleRadiusChange(r: SearchRadius) {
    setRadius(r)
    setSearchRadius(r)
  }

  async function handleDeleteAccount() {
    const confirmed = window.confirm('Delete your account? This cannot be undone.')
    if (!confirmed) return
    try {
      const auth = getFirebaseAuth()
      if (auth.currentUser) await deleteUser(auth.currentUser)
      document.cookie = '__session=; path=/; max-age=0'
      router.replace('/login')
    } catch (err: unknown) {
      const code = (err as { code?: string }).code ?? ''
      if (code === 'auth/requires-recent-login') {
        alert('For security, please sign out and sign back in before deleting your account.')
      } else {
        alert('Failed to delete account. Please try again.')
      }
    }
  }

  async function handleSignOut() {
    await signOut(getFirebaseAuth())
    document.cookie = '__session=; path=/; max-age=0'
    router.replace('/login')
  }

  return (
    <div>
      <PageHeader title="Settings" />

      <div className="px-4 pt-5 space-y-6">
        <div>
          <SectionLabel>Search Radius</SectionLabel>
          <SegmentedControl<SearchRadius>
            options={[{ label: '25 mi', value: '25' }, { label: '50 mi', value: '50' }, { label: '100 mi', value: '100' }]}
            value={radius}
            onChange={handleRadiusChange}
          />
        </div>

        <div>
          <SectionLabel>Theme</SectionLabel>
          <SegmentedControl<Theme>
            options={[{ label: 'Auto', value: 'auto' }, { label: 'Light', value: 'light' }, { label: 'Dark', value: 'dark' }]}
            value={theme}
            onChange={setTheme}
          />
        </div>

        <div>
          <SectionLabel>Account</SectionLabel>
          <div className="bg-(--card) rounded-(--radius-card) overflow-hidden" style={{ boxShadow: 'var(--card-shadow)' }}>
            <button className="flex items-center justify-between w-full px-4 h-[52px] active:opacity-70">
              <span className="text-[17px] text-(--text-primary)">Legal & Support</span>
              <ChevronRight size={18} color="var(--text-secondary)" />
            </button>
            <Divider />
            <div className="flex items-center px-4 h-[52px]">
              <span className="text-[17px] text-(--text-secondary)">Role: Admin</span>
            </div>
          </div>
        </div>

        <div>
          <div className="bg-(--card) rounded-(--radius-card) overflow-hidden" style={{ boxShadow: 'var(--card-shadow)' }}>
            <button onClick={handleDeleteAccount} className="flex items-center w-full px-4 h-[52px] active:opacity-70">
              <span className="text-[17px]" style={{ color: '#FF3B30' }}>Delete Account</span>
            </button>
            <Divider />
            <button onClick={handleSignOut} className="flex items-center w-full px-4 h-[52px] active:opacity-70">
              <span className="text-[17px]" style={{ color: '#FF3B30' }}>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
