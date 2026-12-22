'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { saveSession } from '@/lib/auth';
import Link from 'next/link';
import { AuthCard } from '@/components/auth/AuthCard';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Input';

export default function StudentLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/api/auth/student-login', { username, password });
      saveSession(data);
      router.push('/student/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Login yoki parol noto\'g\'ri');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard
      title="O'quvchi kirishi"
      subtitle="Guruh o'quvchilari uchun"
      footer={
        <Link href="/" className="text-[var(--color-fg)] underline underline-offset-4">
          Bosh sahifaga qaytish
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Login">
          <Input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="username"
            autoComplete="username"
            required
          />
        </Field>
        <Field label="Parol">
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••"
            autoComplete="current-password"
            required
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
        <div className="text-center pt-1">
          <Link
            href="/take-test"
            className="text-sm text-[var(--color-accent)] hover:opacity-80 transition-opacity"
          >
            Umumiy test yechish →
          </Link>
        </div>
      </form>
    </AuthCard>
  );
}
