'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { isLoggedIn, getStoredRole } from '@/lib/auth';

export default function LandingPage() {
  const router = useRouter();

  useEffect(() => {
    if (isLoggedIn()) {
      const role = getStoredRole();
      router.replace(role === 'admin' ? '/admin/dashboard' : '/student/dashboard');
    }
  }, [router]);

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900 font-sans">

      {/* NAV */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-100 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <img src="/logo.svg" alt="SteamTest" className="h-9" />
          <div className="flex items-center gap-3">
            <Link href="/student/login" className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 transition-colors hidden sm:block">
              O'quvchi kirish
            </Link>
            <Link href="/admin/login" className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm">
              Admin kirish
            </Link>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="pt-24 pb-16 md:pt-32 md:pb-24 bg-gradient-to-b from-indigo-50 via-white to-white dark:from-slate-800 dark:via-slate-900 dark:to-slate-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold px-3 py-1.5 rounded-full mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
            Onlayn test platformasi
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-slate-900 dark:text-white leading-tight mb-6">
            Testlarni tez yarating,{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-600">
              natijalarni real vaqtda
            </span>{' '}
            kuzating
          </h1>

          <p className="text-lg sm:text-xl text-slate-500 dark:text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            SteamTest orqali Word fayldan bir zumda test yarating, o'quvchilaringizga tarqating va
            natijalarni bitta sahifada tahlil qiling.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/take-test"
              className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-7 py-3.5 rounded-xl text-base transition-all shadow-lg shadow-indigo-200 dark:shadow-indigo-900/40 hover:scale-[1.02]">
              🚀 Testni boshlash
            </Link>
            <Link href="/admin/login"
              className="inline-flex items-center justify-center gap-2 border-2 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400 dark:hover:border-indigo-500 font-semibold px-7 py-3.5 rounded-xl text-base transition-all hover:scale-[1.02]">
              🎛 Admin panel
            </Link>
          </div>

          {/* Mock dashboard screenshot */}
          <div className="mt-16 rounded-2xl bg-indigo-900 shadow-2xl shadow-indigo-300/30 dark:shadow-indigo-900/60 overflow-hidden border border-indigo-700/50 p-5 text-left">
            <div className="flex items-center gap-2 mb-5">
              <div className="w-3 h-3 rounded-full bg-red-400" />
              <div className="w-3 h-3 rounded-full bg-yellow-400" />
              <div className="w-3 h-3 rounded-full bg-green-400" />
              <span className="ml-3 text-indigo-300 text-xs font-mono opacity-70">steamtest — admin panel</span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
              {[
                { n: '12', label: 'Testlar', c: 'bg-indigo-700/50' },
                { n: '3', label: 'Faol', c: 'bg-emerald-700/40' },
                { n: '8', label: 'Guruhlar', c: 'bg-blue-700/40' },
                { n: '247', label: "O'quvchilar", c: 'bg-purple-700/40' },
              ].map((s) => (
                <div key={s.label} className={`${s.c} rounded-xl p-3`}>
                  <div className="text-2xl font-bold text-white">{s.n}</div>
                  <div className="text-xs text-indigo-200 mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>
            <div className="space-y-2">
              {[
                { title: 'Matematika 7-sinf', login: 'math7', active: true, q: 30, results: 18 },
                { title: 'Ona tili imtihoni', login: 'onatili', active: false, q: 25, results: 42 },
                { title: 'Fizika — Mexanika', login: 'fizika1', active: true, q: 40, results: 7 },
              ].map((t) => (
                <div key={t.login} className="bg-indigo-800/50 rounded-xl px-4 py-3 flex items-center gap-3">
                  <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${t.active ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-white text-sm font-medium">{t.title}</div>
                    <div className="text-indigo-300 text-xs font-mono mt-0.5">login: {t.login} · {t.q} savol · {t.results} natija</div>
                  </div>
                  <div className={`text-xs font-semibold px-2.5 py-1 rounded-full ${t.active ? 'bg-emerald-500/25 text-emerald-300' : 'bg-slate-700 text-slate-400'}`}>
                    {t.active ? '● Faol' : '○ To\'xtatilgan'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="py-14 border-y border-slate-100 dark:border-slate-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {[
              { value: '< 1 daq', label: "Word fayldan test yaratish", icon: '⚡' },
              { value: '2 xil', label: "O'quvchi kirish usuli", icon: '🔑' },
              { value: 'Real vaqt', label: 'WebSocket bilan natijalar', icon: '📡' },
              { value: '100%', label: 'Avtomatik baholash', icon: '✅' },
            ].map((s) => (
              <div key={s.label} className="p-4">
                <div className="text-3xl mb-2">{s.icon}</div>
                <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mb-1">{s.value}</div>
                <div className="text-sm text-slate-500 dark:text-slate-400">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-4">Hamma narsa bir joyda</h2>
            <p className="text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
              Test yaratishdan tortib natijalar tahlilgacha — barchasi bitta qulay platformada
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: '📂', title: 'Word fayldan import', desc: '.docx faylni yuklang — savollar avtomatik tanib olinadi. Daqiqalar o\'rniga soniyalar.', grad: 'from-blue-500 to-indigo-600' },
              { icon: '✏️', title: "Qo'lda test yaratish", desc: "Savollarni o'zingiz kiriting, to'g'ri javobni belgilang. To'liq nazorat sizda.", grad: 'from-violet-500 to-purple-600' },
              { icon: '👥', title: 'Guruh boshqaruvi', desc: "O'quvchilarni guruhlarga bo'ling, login/parollarni CSV faylda yuklab oling.", grad: 'from-emerald-500 to-teal-600' },
              { icon: '📡', title: 'Real vaqt nazorat', desc: "Testni bir tugma bilan boshlang — barcha o'quvchilar bir vaqtda ko'radi (WebSocket).", grad: 'from-orange-500 to-amber-600' },
              { icon: '🛡️', title: 'Proctoring', desc: 'Tab almashtirish, F12, nusxa olish bloklangan. O\'quvchi fokusda qoladi.', grad: 'from-red-500 to-rose-600' },
              { icon: '📊', title: 'Natijalar tahlili', desc: "Har bir o'quvchining har bir javobi ko'rinadi. Izoh qo'shish va o'chirish imkoni.", grad: 'from-pink-500 to-fuchsia-600' },
            ].map((f) => (
              <div key={f.title} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 hover:shadow-xl hover:-translate-y-1 transition-all duration-200">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${f.grad} flex items-center justify-center text-2xl mb-4 shadow-sm`}>
                  {f.icon}
                </div>
                <h3 className="font-semibold text-slate-900 dark:text-white text-base mb-2">{f.title}</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="py-20 bg-slate-50 dark:bg-slate-800/40">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-4">Qanday ishlaydi?</h2>
            <p className="text-slate-500 dark:text-slate-400">3 ta oddiy qadam bilan test o'tkazish</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { step: '01', icon: '📝', title: 'Test yarating', desc: 'Word faylni yuklang yoki savollarni qo\'lda kiriting. Davomiylik, ball va aralash sozlamalarini belgilang.' },
              { step: '02', icon: '▶️', title: 'Testni boshlang', desc: "Tugmani bosing — barcha o'quvchilarga real vaqtda signal ketadi. Xohlaganingizda to'xtating." },
              { step: '03', icon: '📈', title: 'Natijalarni kuzating', desc: "Kim nechta to'g'ri yechdi, qaysi savolda yiqildi — barchasi jadval va tahlilda ko'rinadi." },
            ].map((s) => (
              <div key={s.step} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-7 text-center">
                <div className="text-xs font-bold text-indigo-400 tracking-widest mb-3">QADAM {s.step}</div>
                <div className="text-5xl mb-4">{s.icon}</div>
                <h3 className="font-bold text-slate-900 dark:text-white text-lg mb-2">{s.title}</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TWO MODES */}
      <section className="py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-4">2 xil kirish usuli</h2>
            <p className="text-slate-500 dark:text-slate-400">Ro'yxatdan o'tmasdan yoki shaxsiy kabinet bilan — tanlov sizda</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-2xl border border-indigo-100 dark:border-indigo-800/50 p-8">
              <div className="text-4xl mb-3">🌐</div>
              <div className="text-xs font-bold text-indigo-500 tracking-widest mb-2">UMUMIY KIRISH</div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">Test kodi + Ism</h3>
              <p className="text-slate-600 dark:text-slate-300 text-sm mb-5 leading-relaxed">
                O'quvchi ro'yxatdan o'tmaydi. Test kodi va parolni kiriting, ismingizni yozing — test boshlanadi. Tez, oson, hech qanday tayyorgarliksiz.
              </p>
              <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 mb-6">
                {["Ro'yxatdan o'tish shart emas", "Istalgan qurilmadan kirish", "Natija test oxirida ko'rinadi"].map((i) => (
                  <li key={i} className="flex items-center gap-2"><span className="text-indigo-500 font-bold">✓</span>{i}</li>
                ))}
              </ul>
              <Link href="/take-test" className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors">
                Testni boshlash →
              </Link>
            </div>
            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-2xl border border-emerald-100 dark:border-emerald-800/50 p-8">
              <div className="text-4xl mb-3">🔒</div>
              <div className="text-xs font-bold text-emerald-600 tracking-widest mb-2">GURUH KIRISHI</div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">Shaxsiy kabinet</h3>
              <p className="text-slate-600 dark:text-slate-300 text-sm mb-5 leading-relaxed">
                Admin guruh yaratadi, o'quvchini qo'shadi — tizim avtomatik login va parol beradi. O'quvchi barcha natijalarini kabinetida ko'radi.
              </p>
              <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 mb-6">
                {["Avtomatik login/parol", "Natijalar tarixi saqlanadi", "Qayta yechish so'rovi"].map((i) => (
                  <li key={i} className="flex items-center gap-2"><span className="text-emerald-500 font-bold">✓</span>{i}</li>
                ))}
              </ul>
              <Link href="/student/login" className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors">
                Kabinetga kirish →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CTA BANNER */}
      <section className="py-20 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <div className="relative bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-700 rounded-3xl p-10 md:p-14 text-center overflow-hidden shadow-2xl shadow-indigo-300/40 dark:shadow-indigo-900/60">
            {/* bg circles */}
            <div className="absolute -top-16 -right-16 w-64 h-64 bg-white/5 rounded-full" />
            <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-white/5 rounded-full" />
            <div className="relative">
              <div className="text-5xl mb-4">🎯</div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4">Hoziroq boshlang</h2>
              <p className="text-indigo-100 text-lg mb-8 max-w-lg mx-auto">
                O'rnatish shart emas. Birinchi testingizni 2 daqiqada yarating.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link href="/admin/login" className="inline-flex items-center justify-center gap-2 bg-white text-indigo-700 font-bold px-7 py-3.5 rounded-xl text-base hover:bg-indigo-50 transition-colors shadow-lg">
                  🎛 Admin panel →
                </Link>
                <Link href="/take-test" className="inline-flex items-center justify-center gap-2 bg-white/15 hover:bg-white/25 text-white font-semibold px-7 py-3.5 rounded-xl text-base border border-white/30 transition-colors">
                  📝 Test yechish
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-100 dark:border-slate-800 py-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <img src="/logo.svg" alt="SteamTest" className="h-8" />
              <span className="text-slate-400 text-sm">Onlayn test platformasi</span>
            </div>
            <div className="flex items-center gap-6 text-sm text-slate-400">
              <Link href="/take-test" className="hover:text-indigo-600 transition-colors">Test yechish</Link>
              <Link href="/student/login" className="hover:text-indigo-600 transition-colors">O'quvchi kirish</Link>
              <Link href="/admin/login" className="hover:text-indigo-600 transition-colors">Admin</Link>
            </div>
            <div className="text-xs text-slate-300 dark:text-slate-600">© 2026 SteamTest</div>
          </div>
        </div>
      </footer>

    </div>
  );
}
