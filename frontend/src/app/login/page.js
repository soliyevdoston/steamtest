'use client';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';

export default function SelectLoginPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-indigo-800 to-purple-900 flex flex-col items-center justify-center p-4">
      <div className="mb-10">
        <img src="/logo-white.svg" alt="SteamTest" className="h-14 mx-auto" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 w-full max-w-lg">
        <Link href="/admin/login" className="card p-8 hover:shadow-xl transition-all hover:-translate-y-1 cursor-pointer group text-center">
          <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-900 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:bg-indigo-200 transition-colors">
            <svg className="w-8 h-8 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Admin</h2>
          <p className="text-sm text-slate-500">Test yaratish va boshqarish</p>
        </Link>

        <Link href="/student/login" className="card p-8 hover:shadow-xl transition-all hover:-translate-y-1 cursor-pointer group text-center">
          <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:bg-emerald-200 transition-colors">
            <svg className="w-8 h-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">O'quvchi</h2>
          <p className="text-sm text-slate-500">Guruh o'quvchisi kirishi</p>
        </Link>
      </div>

      <div className="mt-6 text-center">
        <p className="text-indigo-200 text-sm mb-2">Umumiy testga kirish?</p>
        <Link href="/take-test" className="text-white font-semibold underline underline-offset-2 hover:text-indigo-200">
          Test kodi bilan kirish →
        </Link>
      </div>
    </div>
  );
}
