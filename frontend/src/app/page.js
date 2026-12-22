'use client';
import { useEffect, useRef } from 'react';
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
  const gridBgRef = useRef(null);

  useEffect(() => {
    if (isLoggedIn()) {
      const role = getStoredRole();
      router.replace(role === 'admin' ? '/admin/dashboard' : '/student/dashboard');
    }
  }, [router]);

  useEffect(() => {
    let raf, target = 0, current = 0;
    const onScroll = () => { target = window.scrollY; };
    const tick = () => {
      current += (target - current) * 0.07;
      if (gridBgRef.current) {
        const y = current * 0.45;
        gridBgRef.current.style.backgroundPosition = `0px ${y}px, 0px ${y}px, 0px ${y}px, 0px ${y}px`;
      }
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div className="min-h-screen font-sans">

      {/* ── FIXED 3D BACKGROUND ── */}
      <div className="fixed inset-0 -z-10 overflow-hidden bg-white">
        <div
          ref={gridBgRef}
          style={{
            position: 'absolute',
            top: '-90%', left: '-50%', right: '-50%', bottom: '-10%',
            backgroundImage: [
              'linear-gradient(rgba(0,0,0,0.11) 1px, transparent 1px)',
              'linear-gradient(90deg, rgba(0,0,0,0.11) 1px, transparent 1px)',
              'linear-gradient(rgba(0,0,0,0.055) 1px, transparent 1px)',
              'linear-gradient(90deg, rgba(0,0,0,0.055) 1px, transparent 1px)',
            ].join(', '),
            backgroundSize: '60px 60px, 60px 60px, 180px 180px, 180px 180px',
            transform: 'perspective(520px) rotateX(53deg)',
            transformOrigin: '50% 68%',
            willChange: 'background-position',
          }}
        />
        {/* Vanishing point glow */}
        <div className="absolute pointer-events-none" style={{
          top: '58%', left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '600px', height: '160px',
          borderRadius: '50%',
          background: 'radial-gradient(ellipse, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.4) 40%, transparent 70%)',
        }} />
        {/* Top fade — shorter so grid shows in hero */}
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white to-transparent" />
        {/* Bottom fade */}
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white to-transparent" />
        {/* Side fades */}
        <div className="absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-white to-transparent" />
        <div className="absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-white to-transparent" />
      </div>

      {/* NAV */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-b border-zinc-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <img src="/logo.svg" alt="SteamTest" className="h-7 shrink-0" />
            <div className="hidden md:flex items-center gap-6">
              <a href="#xususiyatlar" className="text-sm text-zinc-500 hover:text-zinc-900 transition-colors">Xususiyatlar</a>
              <a href="#qanday" className="text-sm text-zinc-500 hover:text-zinc-900 transition-colors">Qanday ishlaydi</a>
              <a href="#kirish" className="text-sm text-zinc-500 hover:text-zinc-900 transition-colors">Kirish usullari</a>
              <a href="tel:+998903324442" className="text-sm text-zinc-500 hover:text-zinc-900 transition-colors">Bog'lanish</a>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/take-test" className="hidden sm:inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 transition-colors">
              <Globe size={13} /> Umumiy kirish
            </Link>
            <Link href="/login" className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-medium px-3.5 py-1.5 rounded-lg transition-colors">
              <User size={13} /> Kirish
            </Link>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="relative pt-24 pb-20 md:pt-36 md:pb-28 border-b border-zinc-100 overflow-hidden">

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 text-center">
          {/* Badge */}
          <div className="hero-badge inline-flex items-center gap-2 bg-zinc-50 border border-zinc-200 text-zinc-500 text-xs font-medium px-3.5 py-1.5 rounded-full mb-8">
            <span className="dot-live w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
            Steam o'quv markazi · Onlayn test platformasi
          </div>

          {/* Heading */}
          <h1 className="hero-title text-[40px] sm:text-[56px] md:text-[68px] font-extrabold text-zinc-950 leading-[1.06] mb-6 tracking-tight">
            Testlarni tez yarating,
            <br />
            <span className="text-zinc-400">natijalarni real vaqtda</span>{' '}
            kuzating
          </h1>

          {/* Description */}
          <p className="hero-desc text-base sm:text-lg text-zinc-500 max-w-xl mx-auto mb-5 leading-relaxed">
            Word yoki PDF fayldan bir zumda test yarating, o'quvchilaringizga tarqating va natijalarni bitta sahifada tahlil qiling.
          </p>

          {/* Social proof */}
          <div className="hero-proof flex flex-wrap items-center justify-center gap-x-5 gap-y-2 mb-10 text-xs text-zinc-400">
            <span className="flex items-center gap-1.5"><CheckCircle2 size={12} className="text-emerald-500" /> Bepul foydalanish</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 size={12} className="text-emerald-500" /> Ro'yxatdan o'tish shart emas</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 size={12} className="text-emerald-500" /> PDF va Word qabul qiladi</span>
          </div>

          {/* CTA buttons */}
          <div className="hero-btns flex flex-col sm:flex-row gap-3 justify-center items-center">
            <Link href="/take-test"
              className="group inline-flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 text-white font-semibold px-7 py-3.5 rounded-xl text-sm transition-all duration-200 shadow-md shadow-zinc-900/20 hover:shadow-lg hover:-translate-y-0.5">
              <Rocket size={14} />
              Testni boshlash
              <ArrowRight size={13} className="opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all duration-200" />
            </Link>
            <Link href="/login"
              className="inline-flex items-center justify-center gap-2 border border-zinc-200 hover:border-zinc-400 text-zinc-700 font-medium px-7 py-3.5 rounded-xl text-sm transition-all duration-200 hover:-translate-y-0.5">
              <User size={14} /> O'quvchi kabineti
            </Link>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="py-12 border-b border-zinc-100 ">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-zinc-100">
            {STATS.map(({ value, label, Icon }) => (
              <div key={label} className="flex flex-col items-center gap-3 px-6 py-4 text-center">
                <Icon size={18} className="text-zinc-400" />
                <div>
                  <div className="text-2xl font-bold text-zinc-900 tracking-tight">{value}</div>
                  <div className="text-xs text-zinc-400 mt-0.5">{label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="xususiyatlar" className="py-16 border-b border-zinc-100 ">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-zinc-950 mb-3">Hamma narsa bir joyda</h2>
            <p className="text-zinc-400 max-w-md mx-auto text-sm">Test yaratishdan tortib natijalar tahlilgacha</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map(({ Icon, title, desc }) => (
              <div key={title} className="group relative rounded-2xl bg-white border border-zinc-100 shadow-[0_1px_4px_rgba(0,0,0,0.05),0_4px_16px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_32px_rgba(0,0,0,0.11)] hover:-translate-y-1 transition-all duration-200 p-6 overflow-hidden">
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-zinc-200 to-transparent" />
                <div className="w-9 h-9 rounded-xl bg-zinc-50 border border-zinc-100 group-hover:bg-zinc-950 group-hover:border-zinc-950 flex items-center justify-center mb-5 transition-all duration-200">
                  <Icon size={15} className="text-zinc-500 group-hover:text-white transition-colors duration-200" />
                </div>
                <h3 className="font-semibold text-zinc-900 text-sm mb-1.5">{title}</h3>
                <p className="text-zinc-400 text-xs leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="qanday" className="py-16 border-b border-zinc-100 ">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-zinc-950 mb-3">Qanday ishlaydi?</h2>
            <p className="text-zinc-400 text-sm">3 ta oddiy qadam bilan testga kirish</p>
          </div>
          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Connecting dashed line on desktop */}
            <div className="hidden md:block absolute top-[26px] left-[calc(16.66%+8px)] right-[calc(16.66%+8px)] h-px border-t-2 border-dashed border-zinc-200 z-0" />
            {STEPS.map(({ step, Icon, title, desc }, i) => (
              <div key={step} className="relative z-10 rounded-2xl bg-white border border-zinc-100 shadow-[0_1px_4px_rgba(0,0,0,0.05),0_4px_16px_rgba(0,0,0,0.04)] p-6">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-[52px] h-[52px] rounded-2xl bg-zinc-950 flex items-center justify-center shrink-0">
                    <Icon size={20} className="text-white" />
                  </div>
                  <span className="text-[36px] font-black text-zinc-100 leading-none select-none">{step}</span>
                </div>
                <h3 className="font-bold text-zinc-900 text-sm mb-1.5">{title}</h3>
                <p className="text-zinc-400 text-xs leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TWO MODES */}
      <section id="kirish" className="py-16 border-b border-zinc-100 ">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-zinc-950 mb-3">2 xil kirish usuli</h2>
            <p className="text-zinc-400 text-sm">Ro'yxatdan o'tmasdan yoki shaxsiy kabinet bilan</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Card 1 — light */}
            <div className="relative rounded-2xl border border-zinc-100 bg-white shadow-[0_1px_4px_rgba(0,0,0,0.05),0_4px_16px_rgba(0,0,0,0.04)] p-8 flex flex-col overflow-hidden">
              <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-zinc-50 -translate-y-1/2 translate-x-1/2 pointer-events-none" />
              <div className="relative">
                <div className="inline-flex items-center gap-2 bg-zinc-100 text-zinc-500 text-[10px] font-bold tracking-widest px-2.5 py-1 rounded-full mb-6">
                  <Globe size={10} /> UMUMIY KIRISH
                </div>
                <h3 className="text-2xl font-extrabold text-zinc-950 mb-2 tracking-tight">Test kodi + Ism</h3>
                <p className="text-zinc-500 text-sm mb-6 leading-relaxed flex-1">
                  Ro'yxatdan o'tish shart emas. Test kodi va parolni kiriting, ismingizni yozing va boshlang.
                </p>
                <ul className="space-y-2.5 text-xs text-zinc-500 mb-7">
                  {["Ro'yxatdan o'tish shart emas", "Istalgan qurilmadan kirish", "Natija test oxirida ko'rinadi"].map((i) => (
                    <li key={i} className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                        <CheckCircle2 size={9} className="text-emerald-500" />
                      </span> {i}
                    </li>
                  ))}
                </ul>
                <Link href="/take-test" className="inline-flex items-center gap-2 bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold px-5 py-2.5 rounded-xl transition-colors">
                  Boshlash <ArrowRight size={12} />
                </Link>
              </div>
            </div>
            {/* Card 2 — dark */}
            <div className="relative rounded-2xl bg-zinc-950 p-8 flex flex-col overflow-hidden">
              <div className="absolute top-0 right-0 w-56 h-56 rounded-full opacity-5 bg-white -translate-y-1/3 translate-x-1/3 pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-32 h-32 rounded-full opacity-[0.03] bg-white translate-y-1/2 -translate-x-1/3 pointer-events-none" />
              <div className="relative">
                <div className="inline-flex items-center gap-2 bg-zinc-800 text-zinc-400 text-[10px] font-bold tracking-widest px-2.5 py-1 rounded-full mb-6">
                  <Lock size={10} /> GURUH KIRISHI
                </div>
                <h3 className="text-2xl font-extrabold text-white mb-2 tracking-tight">Shaxsiy kabinet</h3>
                <p className="text-zinc-400 text-sm mb-6 leading-relaxed flex-1">
                  Admin guruh yaratadi, o'quvchini qo'shadi — tizim avtomatik login va parol beradi.
                </p>
                <ul className="space-y-2.5 text-xs text-zinc-400 mb-7">
                  {["Avtomatik login/parol", "Natijalar tarixi saqlanadi", "Qayta yechish so'rovi"].map((i) => (
                    <li key={i} className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center shrink-0">
                        <CheckCircle2 size={9} className="text-emerald-400" />
                      </span> {i}
                    </li>
                  ))}
                </ul>
                <Link href="/student/login" className="inline-flex items-center gap-2 bg-white hover:bg-zinc-100 text-zinc-950 text-xs font-semibold px-5 py-2.5 rounded-xl transition-colors">
                  Kabinetga kirish <ArrowRight size={12} />
                </Link>
              </div>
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
      <footer className="border-t border-zinc-100 py-8 ">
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
