'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { isLoggedIn, getStoredRole } from '@/lib/auth';
import {
  Zap, KeyRound, Radio, CheckCircle2,
  FolderOpen, PenLine, Users, Shield, BarChart2,
  Key, TrendingUp, Globe, Lock, Target,
  ArrowRight, User, Rocket,
} from 'lucide-react';

const STATS = [
  { value: '< 1 daq', label: 'Word fayldan test yaratish', Icon: Zap },
  { value: '2 xil', label: "O'quvchi kirish usuli", Icon: KeyRound },
  { value: 'Real vaqt', label: 'WebSocket bilan natijalar', Icon: Radio },
  { value: '100%', label: 'Avtomatik baholash', Icon: CheckCircle2 },
];

const FEATURES = [
  { Icon: FolderOpen, title: 'Word fayldan import', desc: ".docx faylni yuklang — savollar avtomatik tanib olinadi." },
  { Icon: PenLine, title: "Qo'lda test yaratish", desc: "Savollarni o'zingiz kiriting, to'g'ri javobni belgilang." },
  { Icon: Users, title: 'Guruh boshqaruvi', desc: "O'quvchilarni guruhlarga bo'ling, login/parollarni CSV faylda yuklab oling." },
  { Icon: Radio, title: 'Real vaqt nazorat', desc: "Testni bir tugma bilan boshlang — barcha o'quvchilar bir vaqtda ko'radi." },
  { Icon: Shield, title: 'Proctoring', desc: "Tab almashtirish, F12, nusxa olish bloklangan." },
  { Icon: BarChart2, title: 'Natijalar tahlili', desc: "Har bir o'quvchining har bir javobi ko'rinadi. Izoh qo'shish imkoni." },
];

const STEPS = [
  { step: '01', Icon: Key, title: 'Test kodini oling', desc: "O'qituvchingizdan test login va parolini oling." },
  { step: '02', Icon: PenLine, title: 'Testni yeching', desc: "Savollarni diqqat bilan o'qing va javob bering." },
  { step: '03', Icon: TrendingUp, title: "Natijani ko'ring", desc: "Test yakunlangach natijangiz darhol ko'rsatiladi." },
];

export default function LandingPage() {
  const router = useRouter();

  useEffect(() => {
    if (isLoggedIn()) {
      const role = getStoredRole();
      router.replace(role === 'admin' ? '/admin/dashboard' : '/student/dashboard');
    }
  }, [router]);

  return (
    <div className="min-h-screen bg-white font-sans">

      {/* NAV */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-b border-zinc-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <img src="/logo.svg" alt="SteamTest" className="h-7" />
          <div className="flex items-center gap-2">
            <Link href="/take-test" className="hidden sm:inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 transition-colors">
              <Globe size={13} /> Umumiy kirish
            </Link>
            <Link href="/login" className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-950 text-white text-sm font-medium px-3.5 py-1.5 rounded-lg transition-colors">
              <User size={13} /> Kirish
            </Link>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="pt-24 pb-16 md:pt-32 md:pb-20 border-b border-zinc-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <div className="hero-badge inline-flex items-center gap-2 bg-zinc-100 text-zinc-600 text-xs font-medium px-3 py-1.5 rounded-full mb-6">
            <span className="dot-live w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Steam o'quv markazi · Onlayn test platformasi
          </div>

          <h1 className="hero-title text-4xl sm:text-5xl md:text-6xl font-extrabold text-zinc-950 leading-tight mb-5 tracking-tight">
            Testlarni tez yarating,{' '}
            <span className="text-zinc-400">natijalarni real vaqtda</span>{' '}
            kuzating
          </h1>

          <p className="hero-desc text-base sm:text-lg text-zinc-500 max-w-2xl mx-auto mb-8 leading-relaxed">
            Word yoki PDF fayldan bir zumda test yarating, o'quvchilaringizga tarqating va natijalarni bitta sahifada tahlil qiling.
          </p>

          <div className="hero-btns flex flex-col sm:flex-row gap-2.5 justify-center">
            <Link href="/take-test"
              className="inline-flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-950 text-white font-semibold px-6 py-3 rounded-xl text-sm transition-colors">
              <Rocket size={14} /> Testni boshlash
            </Link>
            <Link href="/login"
              className="inline-flex items-center justify-center gap-2 border border-zinc-200 text-zinc-700 hover:border-zinc-400 font-medium px-6 py-3 rounded-xl text-sm transition-colors">
              <User size={14} /> O'quvchi kabineti
            </Link>
          </div>

          {/* Mock dashboard */}
          <div className="hero-dashboard hero-float mt-14 rounded-2xl bg-zinc-950 overflow-hidden border border-zinc-800 p-5 text-left shadow-2xl shadow-black/20">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
              <div className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
              <div className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
              <span className="ml-3 text-zinc-500 text-xs font-mono">steamtest — admin panel</span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              {[
                { n: '12', label: 'Testlar' },
                { n: '3', label: 'Faol' },
                { n: '8', label: 'Guruhlar' },
                { n: '247', label: "O'quvchilar" },
              ].map((s) => (
                <div key={s.label} className="bg-zinc-900 rounded-xl p-3">
                  <div className="text-xl font-bold text-white">{s.n}</div>
                  <div className="text-xs text-zinc-500 mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>
            <div className="space-y-2">
              {[
                { title: 'Matematika 7-sinf', login: 'math7', active: true, q: 30, results: 18 },
                { title: 'Ona tili imtihoni', login: 'onatili', active: false, q: 25, results: 42 },
                { title: 'Fizika — Mexanika', login: 'fizika1', active: true, q: 40, results: 7 },
              ].map((t) => (
                <div key={t.login} className="bg-zinc-900 rounded-xl px-4 py-3 flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full shrink-0 ${t.active ? 'bg-emerald-400 dot-live' : 'bg-zinc-600'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-white text-sm font-medium">{t.title}</div>
                    <div className="text-zinc-500 text-xs font-mono mt-0.5">login: {t.login} · {t.q} savol · {t.results} natija</div>
                  </div>
                  <div className={`text-xs font-medium px-2 py-1 rounded-md ${t.active ? 'bg-emerald-950 text-emerald-400' : 'bg-zinc-800 text-zinc-500'}`}>
                    {t.active ? 'Faol' : "To'xtatilgan"}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="py-12 border-b border-zinc-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {STATS.map(({ value, label, Icon }) => (
              <div key={label} className="p-4">
                <div className="flex justify-center mb-3">
                  <div className="w-9 h-9 rounded-lg bg-zinc-100 flex items-center justify-center">
                    <Icon size={16} className="text-zinc-600" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-zinc-900 mb-1">{value}</div>
                <div className="text-xs text-zinc-500">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="py-16 border-b border-zinc-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-zinc-950 mb-3">Hamma narsa bir joyda</h2>
            <p className="text-zinc-500 max-w-md mx-auto text-sm">Test yaratishdan tortib natijalar tahlilgacha</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map(({ Icon, title, desc }) => (
              <div key={title} className="bg-white rounded-xl border border-zinc-200 p-5 hover:border-zinc-400 transition-colors">
                <div className="w-9 h-9 rounded-lg bg-zinc-100 flex items-center justify-center mb-4">
                  <Icon size={16} className="text-zinc-700" />
                </div>
                <h3 className="font-semibold text-zinc-900 text-sm mb-1.5">{title}</h3>
                <p className="text-zinc-500 text-xs leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="py-16 bg-zinc-50 border-b border-zinc-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-zinc-950 mb-3">Qanday ishlaydi?</h2>
            <p className="text-zinc-500 text-sm">3 ta oddiy qadam bilan testga kirish</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {STEPS.map(({ step, Icon, title, desc }) => (
              <div key={step} className="bg-white rounded-xl border border-zinc-200 p-6 text-center">
                <div className="text-xs font-semibold text-zinc-400 tracking-widest mb-4">QADAM {step}</div>
                <div className="flex justify-center mb-4">
                  <div className="w-12 h-12 rounded-xl bg-zinc-100 flex items-center justify-center">
                    <Icon size={22} className="text-zinc-700" />
                  </div>
                </div>
                <h3 className="font-bold text-zinc-900 text-base mb-2">{title}</h3>
                <p className="text-zinc-500 text-xs leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TWO MODES */}
      <section className="py-16 border-b border-zinc-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-zinc-950 mb-3">2 xil kirish usuli</h2>
            <p className="text-zinc-500 text-sm">Ro'yxatdan o'tmasdan yoki shaxsiy kabinet bilan</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl border border-zinc-200 p-7">
              <div className="w-9 h-9 rounded-lg bg-zinc-100 flex items-center justify-center mb-4">
                <Globe size={16} className="text-zinc-700" />
              </div>
              <div className="text-xs font-semibold text-zinc-400 tracking-widest mb-2">UMUMIY KIRISH</div>
              <h3 className="text-lg font-bold text-zinc-900 mb-2">Test kodi + Ism</h3>
              <p className="text-zinc-500 text-sm mb-4 leading-relaxed">
                O'quvchi ro'yxatdan o'tmaydi. Test kodi va parolni kiriting, ismingizni yozing.
              </p>
              <ul className="space-y-1.5 text-xs text-zinc-500 mb-5">
                {["Ro'yxatdan o'tish shart emas", "Istalgan qurilmadan kirish", "Natija test oxirida ko'rinadi"].map((i) => (
                  <li key={i} className="flex items-center gap-2">
                    <CheckCircle2 size={12} className="text-zinc-400 shrink-0" /> {i}
                  </li>
                ))}
              </ul>
              <Link href="/take-test" className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-950 text-white text-xs font-medium px-4 py-2 rounded-lg transition-colors">
                Boshlash <ArrowRight size={12} />
              </Link>
            </div>
            <div className="bg-white rounded-xl border border-zinc-200 p-7">
              <div className="w-9 h-9 rounded-lg bg-zinc-100 flex items-center justify-center mb-4">
                <Lock size={16} className="text-zinc-700" />
              </div>
              <div className="text-xs font-semibold text-zinc-400 tracking-widest mb-2">GURUH KIRISHI</div>
              <h3 className="text-lg font-bold text-zinc-900 mb-2">Shaxsiy kabinet</h3>
              <p className="text-zinc-500 text-sm mb-4 leading-relaxed">
                Admin guruh yaratadi, o'quvchini qo'shadi — tizim avtomatik login va parol beradi.
              </p>
              <ul className="space-y-1.5 text-xs text-zinc-500 mb-5">
                {["Avtomatik login/parol", "Natijalar tarixi saqlanadi", "Qayta yechish so'rovi"].map((i) => (
                  <li key={i} className="flex items-center gap-2">
                    <CheckCircle2 size={12} className="text-zinc-400 shrink-0" /> {i}
                  </li>
                ))}
              </ul>
              <Link href="/student/login" className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-950 text-white text-xs font-medium px-4 py-2 rounded-lg transition-colors">
                Kabinetga kirish <ArrowRight size={12} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <div className="bg-zinc-950 rounded-2xl p-10 md:p-14 text-center">
            <div className="flex justify-center mb-5">
              <div className="w-12 h-12 rounded-xl bg-zinc-900 flex items-center justify-center">
                <Target size={22} className="text-zinc-300" />
              </div>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-3">Hoziroq boshlang</h2>
            <p className="text-zinc-400 text-sm mb-7 max-w-md mx-auto">
              Test kodi va parolni o'qituvchingizdan oling va darhol boshlang.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
              <Link href="/take-test" className="inline-flex items-center justify-center gap-2 bg-white text-zinc-950 font-semibold px-6 py-3 rounded-xl text-sm hover:bg-zinc-100 transition-colors">
                <Rocket size={14} /> Testni boshlash
              </Link>
              <Link href="/student/login" className="inline-flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-medium px-6 py-3 rounded-xl text-sm border border-zinc-800 transition-colors">
                <User size={14} /> Kabinetga kirish
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-zinc-100 py-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-5">
            <img src="/logo.svg" alt="SteamTest" className="h-6" />
            <div className="flex items-center gap-5 text-xs text-zinc-400">
              <Link href="/take-test" className="hover:text-zinc-900 transition-colors">Umumiy kirish</Link>
              <Link href="/student/login" className="hover:text-zinc-900 transition-colors">Guruh tizimi</Link>
              <span className="text-zinc-300">|</span>
              <a href="tel:+998903324442" className="hover:text-zinc-900 transition-colors">+998 90 332 44 42</a>
              <a href="tel:+998882064442" className="hover:text-zinc-900 transition-colors">+998 88 206 44 42</a>
            </div>
            <div className="text-xs text-zinc-300">© 2026 Steam o'quv markazi</div>
          </div>
        </div>
      </footer>

    </div>
  );
}
