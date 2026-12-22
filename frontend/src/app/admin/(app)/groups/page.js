'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import Link from 'next/link';
import { Plus, Trash2, Download, Users } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button, IconButton } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge } from '@/components/ui/Badge';

export default function GroupsPage() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try { const { data } = await api.get('/api/groups'); setGroups(data); } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const createGroup = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true); setError('');
    try {
      await api.post('/api/groups', { name: newName.trim() });
      setNewName(''); setShowForm(false); load();
    } catch (err) { setError(err.message); }
    setCreating(false);
  };

  const deleteGroup = async (id) => {
    if (!confirm('Guruhni va barcha o\'quvchilarini o\'chirishga ishonchingiz komilmi?')) return;
    try { await api.delete(`/api/groups/${id}`); load(); } catch (err) { alert(err.message); }
  };

  return (
    <div className="max-w-6xl">
      <PageHeader
        title="Guruhlar"
        description="O'quvchi guruhlarini boshqaring"
        action={
          <Button size="sm" onClick={() => setShowForm(!showForm)}>
            <Plus size={14} /> Guruh yaratish
          </Button>
        }
      />

      {showForm && (
        <Card className="mb-6">
          <h3 className="font-semibold mb-4">Yangi guruh</h3>
          <form onSubmit={createGroup} className="flex gap-3">
            <Input
              className="flex-1"
              placeholder="Guruh nomi (masalan: 10-A)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              autoFocus
              required
            />
            <Button type="submit" loading={creating}>Yaratish</Button>
            <Button variant="secondary" type="button" onClick={() => setShowForm(false)}>Bekor</Button>
          </form>
          {error && <p className="text-[var(--color-danger)] text-sm mt-2">{error}</p>}
        </Card>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] h-28 animate-pulse" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <Card>
          <EmptyState
            icon={Users}
            title="Guruhlar yo'q"
            description="Birinchi guruhni yarating va o'quvchilarni qo'shing"
            action={
              <Button size="sm" onClick={() => setShowForm(true)}>
                <Plus size={14} /> Guruh yaratish
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {groups.map((group) => (
            <Card key={group.id} interactive>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-[var(--color-fg)]">{group.name}</h3>
                  <div className="mt-1">
                    <Badge variant="default">{group.studentCount || 0} ta o'quvchi</Badge>
                  </div>
                </div>
                <IconButton
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteGroup(group.id)}
                  className="hover:text-[var(--color-danger)] -mt-0.5 -mr-1"
                  title="O'chirish"
                >
                  <Trash2 size={13} />
                </IconButton>
              </div>
              <div className="flex gap-2 mt-4">
                <Link href={`/admin/groups/${group.id}`} className="flex-1">
                  <Button variant="primary" size="sm" className="w-full">Batafsil</Button>
                </Link>
                <a
                  href={`${process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5001'}/api/groups/${group.id}/credentials.xlsx`}
                  title="Excel yuklab olish"
                >
                  <Button variant="outline" size="sm"><Download size={13} /> Excel</Button>
                </a>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
