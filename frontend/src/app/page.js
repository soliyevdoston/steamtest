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
  const heroRef = useRef(null);
  const gridRef = useRef(null);
  const glowRef = useRef(null);

  useEffect(() => {
    if (isLoggedIn()) {
      const role = getStoredRole();
      router.replace(role === 'admin' ? '/admin/dashboard' : '/student/dashboard');
    }
  }, [router]);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    let tx = 0, ty = 0, cx = 0, cy = 0, raf;

    const onMove = (e) => {
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top)  / r.height - 0.5) * 2;
    };

    const tick = () => {
      cx += (tx - cx) * 0.055;
      cy += (ty - cy) * 0.055;
      if (gridRef.current) {
        gridRef.current.style.transform =
          `perspective(380px) rotateX(62deg) translateX(${cx * 30}px) translateY(${cy * 8}px)`;
      }
      if (glowRef.current) {
        glowRef.current.style.transform =
          `translate(calc(-50% + ${cx * 55}px), ${cy * 20}px)`;
      }
      raf = requestAnimationFrame(tick);
    };

    hero.addEventListener('mousemove', onMove);
    raf = requestAnimationFrame(tick);
    return () => { hero.removeEventListener('mousemove', onMove); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div className="min-h-screen font-sans">

      {/* NAV */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-zinc-950/80 backdrop-blur-md border-b border-white/5">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <img src="/logo-white.svg" alt="SteamTest" className="h-7" />
          <div className="flex items-center gap-2">
            <Link href="/take-test" className="hidden sm:inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition-colors">
              <Globe size={13} /> Umumiy kirish
            </Link>
            <Link href="/login" className="inline-flex items-center gap-1.5 bg-white hover:bg-zinc-100 text-zinc-950 text-sm font-medium px-3.5 py-1.5 rounded-lg transition-colors">
              <User size={13} /> Kirish
            </Link>
          </div>
        </div>
      </nav>

      {/* HERO — dark */}
      <section ref={heroRef} className="relative pt-24 pb-20 md:pt-32 md:pb-28 overflow-hidden bg-zinc-950">
        {/* 3D background */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {/* 3D perspective grid */}
          <div
            ref={gridRef}
            className="absolute inset-x-[-40%] bottom-0 h-[60%]"
            style={{
              backgroundImage: [
                'linear-gradient(rgba(255,255,255,0.07) 1px, transparent 1px)',
                'linear-gradient(90deg, rgba(255,255,255,0.07) 1px, transparent 1px)',
                'linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px)',
                'linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)',
              ].join(', '),
              backgroundSize: '50px 50px, 50px 50px, 150px 150px, 150px 150px',
              transformOrigin: '50% 100%',
              transform: 'perspective(380px) rotateX(60deg)',
              maskImage: 'linear-gradient(to top, black 0%, black 30%, transparent 70%)',
              WebkitMaskImage: 'linear-gradient(to top, black 0%, black 30%, transparent 70%)',
              willChange: 'transform',
            }}
          />
          {/* Horizon glow — colored */}
          <div
            ref={glowRef}
            className="absolute bottom-[26%] w-[600px] h-[90px] rounded-full blur-[55px]"
            style={{
              left: '50%',
              transform: 'translate(-50%, 0)',
              background: 'radial-gradient(ellipse, rgba(99,102,241,0.55) 0%, rgba(16,185,129,0.15) 60%, transparent 100%)',
              willChange: 'transform',
            }}
          />
          {/* Top center soft glow */}
          <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[500px] h-[400px] rounded-full blur-[90px]"
            style={{ background: 'radial-gradient(ellipse, rgba(99,102,241,0.18) 0%, transparent 70%)' }} />
          {/* Side vignettes */}
          <div className="absolute inset-y-0 left-0 w-40 bg-gradient-to-r from-zinc-950 to-transparent" />
          <div className="absolute inset-y-0 right-0 w-40 bg-gradient-to-l from-zinc-950 to-transparent" />
          {/* Top fade */}
          <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-zinc-950 to-transparent" />
          {/* Bottom fade into next section */}
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-zinc-950 to-transparent" />
        </div>

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 text-center">
          {/* Badge */}
          <div className="hero-badge inline-flex items-center gap-2 bg-white/5 border border-white/10 text-zinc-400 text-xs font-medium px-3.5 py-1.5 rounded-full mb-7 backdrop-blur-sm">
            <span className="dot-live w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
            Steam o'quv markazi · Onlayn test platformasi
          </div>

          {/* Heading */}
          <h1 className="hero-title text-[40px] sm:text-[56px] md:text-[68px] font-extrabold text-white leading-[1.06] mb-6 tracking-tight">
            Testlarni tez yarating,
            <br />
            <span className="text-zinc-500">natijalarni real vaqtda</span>{' '}
            kuzating
          </h1>

          {/* Description */}
          <p className="hero-desc text-base sm:text-lg text-zinc-400 max-w-xl mx-auto mb-5 leading-relaxed">
            Word yoki PDF fayldan bir zumda test yarating, o'quvchilaringizga tarqating va natijalarni bitta sahifada tahlil qiling.
          </p>

          {/* Social proof */}
          <div className="hero-proof flex flex-wrap items-center justify-center gap-x-5 gap-y-2 mb-9 text-xs text-zinc-500">
            <span className="flex items-center gap-1.5"><CheckCircle2 size={12} className="text-emerald-400" /> Bepul foydalanish</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 size={12} className="text-emerald-400" /> Ro'yxatdan o'tish shart emas</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 size={12} className="text-emerald-400" /> PDF va Word qabul qiladi</span>
          </div>

          {/* CTA buttons */}
          <div className="hero-btns flex flex-col sm:flex-row gap-3 justify-center items-center">
            <Link href="/take-test"
              className="group inline-flex items-center justify-center gap-2 bg-white hover:bg-zinc-100 text-zinc-950 font-semibold px-7 py-3.5 rounded-xl text-sm transition-all duration-200 shadow-lg shadow-black/30 hover:-translate-y-0.5">
              <Rocket size={14} />
              Testni boshlash
              <ArrowRight size={13} className="opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all duration-200" />
            </Link>
            <Link href="/login"
              className="inline-flex items-center justify-center gap-2 bg-white/5 border border-white/10 hover:bg-white/10 text-zinc-300 font-medium px-7 py-3.5 rounded-xl text-sm transition-all duration-200 hover:-translate-y-0.5 backdrop-blur-sm">
              <User size={14} /> O'quvchi kabineti
            </Link>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="py-12 border-b border-zinc-100">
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
      <section className="py-16 border-b border-zinc-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-zinc-950 mb-3">Hamma narsa bir joyda</h2>
            <p className="text-zinc-400 max-w-md mx-auto text-sm">Test yaratishdan tortib natijalar tahlilgacha</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {FEATURES.map(({ Icon, title, desc }) => (
              <div key={title} className="group rounded-2xl border border-zinc-200 bg-white p-6 hover:border-zinc-950 hover:shadow-sm transition-all duration-200">
                <div className="w-8 h-8 rounded-lg bg-zinc-950 flex items-center justify-center mb-5">
                  <Icon size={15} className="text-white" />
                </div>
                <h3 className="font-semibold text-zinc-900 text-sm mb-1.5">{title}</h3>
                <p className="text-zinc-400 text-xs leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="py-16 border-b border-zinc-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-zinc-950 mb-3">Qanday ishlaydi?</h2>
            <p className="text-zinc-400 text-sm">3 ta oddiy qadam bilan testga kirish</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {STEPS.map(({ step, Icon, title, desc }) => (
              <div key={step} className="relative rounded-2xl border border-zinc-200 bg-white p-6">
                <div className="absolute top-5 right-5 text-[40px] font-black text-zinc-100 leading-none select-none">{step}</div>
                <div className="w-10 h-10 rounded-xl bg-zinc-950 flex items-center justify-center mb-5">
                  <Icon size={18} className="text-white" />
                </div>
                <h3 className="font-bold text-zinc-900 text-sm mb-1.5">{title}</h3>
                <p className="text-zinc-400 text-xs leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TWO MODES */}
      <section className="py-16 border-b border-zinc-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-zinc-950 mb-3">2 xil kirish usuli</h2>
            <p className="text-zinc-400 text-sm">Ro'yxatdan o'tmasdan yoki shaxsiy kabinet bilan</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Card 1 — light */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-7 flex flex-col">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-xl bg-zinc-100 flex items-center justify-center">
                  <Globe size={16} className="text-zinc-700" />
                </div>
                <span className="text-xs font-semibold text-zinc-400 tracking-widest">UMUMIY KIRISH</span>
              </div>
              <h3 className="text-xl font-bold text-zinc-900 mb-2">Test kodi + Ism</h3>
              <p className="text-zinc-500 text-sm mb-5 leading-relaxed flex-1">
                O'quvchi ro'yxatdan o'tmaydi. Test kodi va parolni kiriting, ismingizni yozing.
              </p>
              <ul className="space-y-2 text-xs text-zinc-500 mb-6">
                {["Ro'yxatdan o'tish shart emas", "Istalgan qurilmadan kirish", "Natija test oxirida ko'rinadi"].map((i) => (
                  <li key={i} className="flex items-center gap-2">
                    <CheckCircle2 size={12} className="text-emerald-500 shrink-0" /> {i}
                  </li>
                ))}
              </ul>
              <Link href="/take-test" className="inline-flex items-center gap-1.5 border border-zinc-900 text-zinc-900 hover:bg-zinc-900 hover:text-white text-xs font-medium px-4 py-2 rounded-lg transition-all w-fit">
                Boshlash <ArrowRight size={12} />
              </Link>
            </div>
            {/* Card 2 — dark */}
            <div className="rounded-2xl bg-zinc-950 p-7 flex flex-col">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-xl bg-zinc-800 flex items-center justify-center">
                  <Lock size={16} className="text-zinc-300" />
                </div>
                <span className="text-xs font-semibold text-zinc-500 tracking-widest">GURUH KIRISHI</span>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Shaxsiy kabinet</h3>
              <p className="text-zinc-400 text-sm mb-5 leading-relaxed flex-1">
                Admin guruh yaratadi, o'quvchini qo'shadi — tizim avtomatik login va parol beradi.
              </p>
              <ul className="space-y-2 text-xs text-zinc-400 mb-6">
                {["Avtomatik login/parol", "Natijalar tarixi saqlanadi", "Qayta yechish so'rovi"].map((i) => (
                  <li key={i} className="flex items-center gap-2">
                    <CheckCircle2 size={12} className="text-emerald-400 shrink-0" /> {i}
                  </li>
                ))}
              </ul>
              <Link href="/student/login" className="inline-flex items-center gap-1.5 bg-white hover:bg-zinc-100 text-zinc-900 text-xs font-medium px-4 py-2 rounded-lg transition-colors w-fit">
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
