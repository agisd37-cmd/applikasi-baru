import React, {useState} from 'react';
import {Eye, EyeOff, Lock, ShieldCheck, Store, User} from 'lucide-react';
import {AREA7_STORES} from '../data/area7Data';
import type {UserRole} from '../hooks/useAuth';

interface LoginScreenProps {
  needsSetup: boolean;
  loading: boolean;
  error: string | null;
  onClearError: () => void;
  onSetup: (username: string, password: string) => Promise<boolean>;
  onLogin: (
    username: string,
    password: string,
    role: UserRole,
    storeScope: string,
  ) => Promise<boolean>;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  needsSetup,
  loading,
  error,
  onClearError,
  onSetup,
  onLogin,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRole>('AREA_MANAGER');
  const [storeScope, setStoreScope] = useState<string>(AREA7_STORES[0]?.id || 'A310');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      if (needsSetup) {
        await onSetup(username, password);
      } else {
        await onLogin(username, password, role, storeScope);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="a7-page flex min-h-screen w-full max-w-full flex-col items-center justify-center overflow-x-clip px-4 py-8">
      <div className="w-full min-w-0 max-w-md overflow-hidden rounded-3xl border border-[color:var(--a7-border)] shadow-2xl">
        <div className="a7-hero px-6 py-7 text-center text-white">
          <div className="mx-auto mb-3 h-16 w-16 overflow-hidden rounded-2xl bg-white p-1 shadow-lg ring-2 ring-white/50">
            <img
              src="/assets/aistudio/images_ca347f3f.jpeg"
              alt="Logo AZKO Area 7"
              className="h-full w-full rounded-xl object-cover"
            />
          </div>
          <h1 className="font-display text-xl font-extrabold tracking-tight">
            Monitoring Area 7
          </h1>
          <p className="mt-1 text-xs text-white/85">
            {needsSetup
              ? 'Aktivasi Akses Pertama Kali · AZKO Portal'
              : 'Masuk untuk mengakses laporan penjualan live'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="a7-card space-y-4 px-6 py-6">
          {needsSetup && (
            <div className="a7-card-soft flex items-start gap-2.5 rounded-2xl border p-3 text-xs">
              <ShieldCheck className="a7-accent mt-0.5 h-4 w-4 shrink-0" />
              <div className="a7-text-mut leading-relaxed">
                Tentukan <b className="a7-text-main">Username</b> dan{' '}
                <b className="a7-text-main">Kata Sandi</b> admin untuk mengunci akses data Area 7.
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-500">
              {error}
            </div>
          )}

          <div>
            <label className="a7-text-main mb-1.5 block text-xs font-bold">
              Username
            </label>
            <div className="relative">
              <User className="a7-text-mut pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2" />
              <input
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) onClearError();
                }}
                placeholder="Masukkan username"
                required
                className="a7-input min-h-[46px] w-full rounded-xl border pl-10 pr-3.5 text-sm font-medium"
              />
            </div>
          </div>

          <div>
            <label className="a7-text-main mb-1.5 block text-xs font-bold">
              Kata Sandi
            </label>
            <div className="relative">
              <Lock className="a7-text-mut pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) onClearError();
                }}
                placeholder="Masukkan kata sandi"
                required
                className="a7-input min-h-[46px] w-full rounded-xl border pl-10 pr-11 text-sm font-medium"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="a7-text-mut absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
                aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {!needsSetup && (
            <div className="space-y-2.5 pt-1">
              <label className="a7-text-main block text-xs font-bold">
                Hak Akses Tampilan
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRole('AREA_MANAGER')}
                  className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    role === 'AREA_MANAGER'
                      ? 'a7-btn-primary border-transparent'
                      : 'a7-card-soft a7-text-mut'
                  }`}
                >
                  Area Manager (16 Toko)
                </button>
                <button
                  type="button"
                  onClick={() => setRole('STORE_HEAD')}
                  className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    role === 'STORE_HEAD'
                      ? 'a7-btn-primary border-transparent'
                      : 'a7-card-soft a7-text-mut'
                  }`}
                >
                  Kepala Toko (1 Toko)
                </button>
              </div>

              {role === 'STORE_HEAD' && (
                <div>
                  <label className="a7-text-mut mb-1 flex items-center gap-1.5 text-[11px] font-semibold">
                    <Store className="h-3.5 w-3.5" />
                    Pilih Toko Tugas
                  </label>
                  <select
                    value={storeScope}
                    onChange={(e) => setStoreScope(e.target.value)}
                    className="a7-input min-h-[42px] w-full rounded-xl border px-3 py-2 text-xs font-semibold"
                  >
                    {AREA7_STORES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.id} · {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || submitting}
            className="a7-btn-primary mt-2 min-h-[46px] w-full rounded-xl px-4 py-3 text-sm font-bold transition disabled:opacity-60"
          >
            {submitting
              ? 'Memproses...'
              : needsSetup
                ? 'Aktifkan & Masuk'
                : 'Masuk ke Dashboard'}
          </button>

          <p className="a7-text-mut pt-1 text-center text-[11px]">
            Made By Agis.d copyright 2026
          </p>
        </form>
      </div>
    </div>
  );
};
