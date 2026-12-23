'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { User, Users, Hash, CalendarDays } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Avatar } from '@/components/ui/Avatar';
import { StatCard } from '@/components/ui/StatCard';

export default function StudentProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/student/me')
      .then(({ data }) => setProfile(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const joinDate = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('uz-UZ', { year: 'numeric', month: 'long', day: 'numeric' })
    : '';

  return (
    <div className="max-w-2xl">
      <PageHeader title="Profil" description="Shaxsiy ma'lumotlaringiz" />

      {loading ? (
        <div className="space-y-4">
          <div className="h-32 rounded-2xl bg-[var(--color-bg-muted)] animate-pulse" />
          <div className="h-20 rounded-xl bg-[var(--color-bg-muted)] animate-pulse" />
        </div>
      ) : !profile ? (
        <Card>
          <p className="text-sm text-[var(--color-fg-muted)] text-center py-6">
            Ma'lumot yuklanmadi. Qayta kiring.
          </p>
        </Card>
      ) : (
        <>
          {/* Avatar card */}
          <Card className="mb-4">
            <div className="flex items-center gap-4">
              <Avatar name={profile.fullName} size="xl" />
              <div>
                <div className="text-xl font-bold tracking-tight">{profile.fullName}</div>
                <div className="text-sm text-[var(--color-fg-muted)] mt-0.5">@{profile.username}</div>
              </div>
            </div>
          </Card>

          {/* Info row */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            <StatCard label="Guruh" value={profile.groupName || '—'} icon={Users} tone="slate" />
            <StatCard label="Yechilgan testlar" value={profile.resultsCount} icon={Hash} tone="slate" />
          </div>

          {/* Details card */}
          <Card>
            <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
              <User size={15} /> Ma'lumotlar
            </h3>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between items-center py-2 border-b border-[var(--color-border-subtle)]">
                <dt className="text-[var(--color-fg-muted)]">Ism Familiya</dt>
                <dd className="font-medium">{profile.fullName}</dd>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-[var(--color-border-subtle)]">
                <dt className="text-[var(--color-fg-muted)]">Login</dt>
                <dd className="font-medium font-mono">@{profile.username}</dd>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-[var(--color-border-subtle)]">
                <dt className="text-[var(--color-fg-muted)]">Guruh</dt>
                <dd className="font-medium">{profile.groupName || '—'}</dd>
              </div>
              <div className="flex justify-between items-center py-2">
                <dt className="text-[var(--color-fg-muted)] flex items-center gap-1.5">
                  <CalendarDays size={13} /> Qo'shilgan sana
                </dt>
                <dd className="font-medium">{joinDate}</dd>
              </div>
            </dl>
          </Card>
        </>
      )}
    </div>
  );
}
