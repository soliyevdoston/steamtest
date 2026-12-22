'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { saveSession } from '@/lib/auth';
import Link from 'next/link';
import { AuthCard } from '@/components/auth/AuthCard';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Input';

export default function AdminLoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/api/auth/admin-login', form);
      saveSession(data);
      router.push('/admin/dashboard');
    } catch (err) {
      setError(err.message || 'Login yoki parol noto\'g\'ri');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard
      title="Admin kirish"
      subtitle="Platformani boshqarish uchun kiring"
      footer={
        <Link href="/" className="text-[var(--color-fg)] underline underline-offset-4">
          Bosh sahifaga qaytish
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Login">
          <Input
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            placeholder="admin"
            required
            autoFocus
          />
        </Field>
        <Field label="Parol">
          <Input
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="••••••"
            required
            autoComplete="current-password"
          />
        </Field>
        {error && (
          <div className="rounded-lg border border-[var(--color-danger)]/30 bg-[var(--color-danger-bg)] p-3 text-sm text-[var(--color-danger)]">
            {error}
          </div>
        )}
        <Button type="submit" loading={loading} size="lg" className="w-full mt-1">
          Kirish
        </Button>
      </form>
    </AuthCard>
  );
}
