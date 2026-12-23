'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import Link from 'next/link';
import { ChevronLeft, Download, Pencil, Trash2, Users, ClipboardList, UserPlus, X, LogOut } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button, IconButton } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Input';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

export default function GroupDetailPage() {
  const { id } = useParams();
  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newStudent, setNewStudent] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [showBulk, setShowBulk] = useState(false);
  const [error, setError] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [groupName, setGroupName] = useState('');

  // Add existing student modal
  const [showAddExisting, setShowAddExisting] = useState(false);
  const [availableStudents, setAvailableStudents] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [addingExisting, setAddingExisting] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get(`/api/groups/${id}`);
      setGroup(data);
      setGroupName(data.name);
    } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, [id]);

  const openAddExisting = async () => {
    try {
      const { data } = await api.get(`/api/groups/${id}/available-students`);
      setAvailableStudents(data);
      setSearchQuery('');
      setShowAddExisting(true);
    } catch {}
  };

  const addExistingStudent = async (studentId) => {
    setAddingExisting(true);
    try {
      await api.post(`/api/groups/${id}/members/${studentId}`);
      setShowAddExisting(false);
      load();
    } catch (err) {
      alert(err.message || "Qo'shib bo'lmadi");
    }
    setAddingExisting(false);
  };

  const removeFromGroup = async (studentId) => {
    if (!confirm("O'quvchini bu guruhdan chiqarish?")) return;
    try {
      await api.delete(`/api/groups/${id}/members/${studentId}`);
      load();
    } catch (err) {
      alert(err.message || "Chiqarib bo'lmadi");
    }
  };

  const addStudent = async (e) => {
    e.preventDefault();
    if (!newStudent.trim()) return;
    setAdding(true); setError('');
    try { await api.post(`/api/groups/${id}/students`, { fullName: newStudent.trim() }); setNewStudent(''); load(); }
    catch (err) { setError(err.message); }
    setAdding(false);
  };

  const addBulk = async (e) => {
    e.preventDefault();
    const names = bulkText.split('\n').map((n) => n.trim()).filter(Boolean);
    if (!names.length) return;
    setAdding(true); setError('');
    try { await api.post(`/api/groups/${id}/students/bulk`, { fullNames: names }); setBulkText(''); setShowBulk(false); load(); }
    catch (err) { setError(err.message); }
    setAdding(false);
  };

  const deleteStudent = async (studentId) => {
    if (!confirm("O'quvchini butunlay o'chirishga ishonchingiz komilmi?")) return;
    try { await api.delete(`/api/groups/students/${studentId}`); load(); }
    catch (err) { alert(err.message); }
  };

  const saveGroupName = async () => {
    if (!groupName.trim()) return;
    try { await api.put(`/api/groups/${id}`, { name: groupName.trim() }); setEditingName(false); load(); }
    catch (err) { alert(err.message); }
  };

  const BASE = 'https://api.steamtest.uz';

  const filteredAvailable = availableStudents.filter((s) =>
    s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) return <div className="flex items-center justify-center h-64 text-[var(--color-fg-muted)]">Yuklanmoqda...</div>;
  if (!group) return <div className="text-center py-16 text-[var(--color-danger)]">Guruh topilmadi</div>;

  const primaryStudents = group.students?.filter((s) => s.isPrimary) || [];
  const secondaryStudents = group.students?.filter((s) => !s.isPrimary) || [];

  return (
    <div>
      {/* Add existing student modal */}
      {showAddExisting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-[var(--color-bg)] rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)]">
              <h3 className="font-semibold">Mavjud o'quvchini qo'shish</h3>
              <button onClick={() => setShowAddExisting(false)} className="text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]">
                <X size={18} />
              </button>
            </div>
            <div className="p-4">
              <Input
                autoFocus
                placeholder="Ism yoki login bo'yicha qidirish..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="mb-3"
              />
              <div className="max-h-64 overflow-y-auto space-y-1">
                {filteredAvailable.length === 0 ? (
                  <p className="text-center text-sm text-[var(--color-fg-muted)] py-6">
                    {searchQuery ? 'Topilmadi' : "Qo'shish mumkin bo'lgan o'quvchi yo'q"}
                  </p>
                ) : filteredAvailable.map((s) => (
                  <button
                    key={s.id}
                    disabled={addingExisting}
                    onClick={() => addExistingStudent(s.id)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-[var(--color-bg-muted)] text-left transition-colors"
                  >
                    <Avatar name={s.fullName} size="xs" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{s.fullName}</div>
                      <div className="text-xs text-[var(--color-fg-muted)]">@{s.username}</div>
                    </div>
                    <UserPlus size={14} className="text-indigo-500 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/groups"
          className="flex items-center justify-center h-8 w-8 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] shadow-[var(--shadow-xs)] transition-colors"
        >
          <ChevronLeft size={16} />
        </Link>

        {editingName ? (
          <div className="flex items-center gap-2">
            <Input className="text-xl font-bold w-48" value={groupName} onChange={(e) => setGroupName(e.target.value)} />
            <Button size="sm" onClick={saveGroupName}>Saqlash</Button>
            <Button size="sm" variant="secondary" onClick={() => setEditingName(false)}>Bekor</Button>
          </div>
        ) : (
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            {group.name}
            <button onClick={() => setEditingName(true)} className="text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] p-1 transition-colors">
              <Pencil size={14} />
            </button>
          </h1>
        )}
        <Badge variant="default" size="sm">{group.students?.length || 0} ta o'quvchi</Badge>
      </div>

      <div className="flex gap-3 mb-6 flex-wrap">
        <Button variant="secondary" onClick={() => setShowBulk(!showBulk)}>
          <ClipboardList size={14} /> Ko'p qo'shish
        </Button>
        <Button variant="secondary" onClick={openAddExisting}>
          <UserPlus size={14} /> Mavjud o'quvchi
        </Button>
        <a href={`${BASE}/api/groups/${id}/credentials.xlsx`}>
          <Button variant="outline">
            <Download size={14} /> Excel yuklab olish
          </Button>
        </a>
      </div>

      <Card className="mb-5">
        <h2 className="font-semibold mb-3">Yangi o'quvchi qo'shish</h2>
        <form onSubmit={addStudent} className="flex gap-3">
          <Input className="flex-1" placeholder="Ism Familya" value={newStudent} onChange={(e) => setNewStudent(e.target.value)} required />
          <Button type="submit" loading={adding}>Qo'shish</Button>
        </form>
        {error && <p className="text-[var(--color-danger)] text-sm mt-2">{error}</p>}
      </Card>

      {showBulk && (
        <Card className="mb-5">
          <h2 className="font-semibold mb-1">Ko'p o'quvchi qo'shish</h2>
          <p className="text-sm text-[var(--color-fg-muted)] mb-3">Har qatorda bir ism</p>
          <form onSubmit={addBulk}>
            <Textarea className="h-36 resize-none font-mono text-sm" placeholder={"Alisher Nazarov\nMalika Rahimova\nSardor Toshmatov"} value={bulkText} onChange={(e) => setBulkText(e.target.value)} required />
            <div className="flex gap-3 mt-3">
              <Button type="submit" loading={adding}>Qo'shish ({bulkText.split('\n').filter((l) => l.trim()).length} ta)</Button>
              <Button type="button" variant="secondary" onClick={() => setShowBulk(false)}>Bekor</Button>
            </div>
          </form>
        </Card>
      )}

      {/* Primary students */}
      <Card padding="none" className="mb-4">
        <div className="p-5 border-b border-[var(--color-border)] flex items-center justify-between">
          <h2 className="font-semibold">Asosiy o'quvchilar</h2>
          <span className="text-xs text-[var(--color-fg-muted)]">{primaryStudents.length} ta</span>
        </div>
        {!primaryStudents.length ? (
          <div className="p-8"><EmptyState icon={Users} title="Hali o'quvchi yo'q" description="Yuqoridagi formadan o'quvchi qo'shing" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--color-bg-subtle)]">
                <tr>
                  <th className="text-left px-4 py-3 text-[var(--color-fg-muted)] font-medium">#</th>
                  <th className="text-left px-4 py-3 text-[var(--color-fg-muted)] font-medium">Ism-Familya</th>
                  <th className="text-left px-4 py-3 text-[var(--color-fg-muted)] font-medium">Login</th>
                  <th className="text-left px-4 py-3 text-[var(--color-fg-muted)] font-medium">Parol</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {primaryStudents.map((s, i) => (
                  <tr key={s.id} className="hover:bg-[var(--color-bg-subtle)] transition-colors">
                    <td className="px-4 py-3 text-[var(--color-fg-muted)]">{i + 1}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Avatar name={s.fullName} size="xs" />
                        <span className="font-medium text-[var(--color-fg)]">{s.fullName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[var(--color-accent)]">{s.username}</td>
                    <td className="px-4 py-3 font-mono text-[var(--color-fg-muted)]">{s.plainPass}</td>
                    <td className="px-4 py-3 text-right">
                      <IconButton variant="ghost" size="sm" onClick={() => deleteStudent(s.id)} className="text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)]">
                        <Trash2 size={13} />
                      </IconButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Secondary / extra group students */}
      {secondaryStudents.length > 0 && (
        <Card padding="none">
          <div className="p-5 border-b border-[var(--color-border)] flex items-center justify-between">
            <div>
              <h2 className="font-semibold">Qo'shimcha guruh a'zolari</h2>
              <p className="text-xs text-[var(--color-fg-muted)] mt-0.5">Boshqa guruhdan qo'shilgan o'quvchilar</p>
            </div>
            <span className="text-xs text-[var(--color-fg-muted)]">{secondaryStudents.length} ta</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--color-bg-subtle)]">
                <tr>
                  <th className="text-left px-4 py-3 text-[var(--color-fg-muted)] font-medium">#</th>
                  <th className="text-left px-4 py-3 text-[var(--color-fg-muted)] font-medium">Ism-Familya</th>
                  <th className="text-left px-4 py-3 text-[var(--color-fg-muted)] font-medium">Login</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {secondaryStudents.map((s, i) => (
                  <tr key={s.id} className="hover:bg-[var(--color-bg-subtle)] transition-colors">
                    <td className="px-4 py-3 text-[var(--color-fg-muted)]">{i + 1}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Avatar name={s.fullName} size="xs" />
                        <span className="font-medium text-[var(--color-fg)]">{s.fullName}</span>
                        <Badge variant="secondary" size="xs">Qo'shimcha</Badge>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[var(--color-accent)]">{s.username}</td>
                    <td className="px-4 py-3 text-right">
                      <IconButton
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFromGroup(s.id)}
                        title="Guruhdan chiqarish"
                        className="text-[var(--color-fg-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)]"
                      >
                        <LogOut size={13} />
                      </IconButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
