import React from 'react';

interface SplashScreenProps {
  visible: boolean;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({visible}) => {
  return (
    <div
      aria-hidden={!visible}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#00182a] px-6 text-white transition-opacity duration-500 ${
        visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      {/* Orbiting Multi-Color Rings + Pulsing Area 7 Logo */}
      <div className="relative flex h-44 w-44 items-center justify-center sm:h-48 sm:w-48">
        {/* Outer rotating colorful ring */}
        <div
          className="absolute inset-0 rounded-full p-[3px] animate-[spin_2.6s_linear_infinite] motion-reduce:animate-none"
          style={{
            background:
              'conic-gradient(from 0deg, #38bdf8, #818cf8, #f43f5e, #f59e0b, #10b981, #38bdf8)',
          }}
        >
          <div className="h-full w-full rounded-full bg-[#00182a]" />
        </div>

        {/* Soft ambient glow ring */}
        <div
          className="absolute inset-2 rounded-full opacity-55 blur-md animate-[spin_4s_linear_infinite_reverse] motion-reduce:animate-none"
          style={{
            background:
              'conic-gradient(from 180deg, #22d3ee, #6366f1, #ec4899, #f59e0b, #22d3ee)',
          }}
        />

        {/* Inner counter-rotating accent arc */}
        <div
          className="absolute inset-3 rounded-full p-[2px] animate-[spin_3.2s_linear_infinite_reverse] motion-reduce:animate-none"
          style={{
            background:
              'conic-gradient(from 90deg, rgba(56,189,248,0.95), transparent 35%, rgba(244,63,94,0.95) 65%, transparent 90%, rgba(56,189,248,0.95))',
          }}
        >
          <div className="h-full w-full rounded-full bg-[#00182a]" />
        </div>

        {/* Pulsing Area 7 Logo */}
        <div className="relative z-10 flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-[#00182a] shadow-2xl ring-2 ring-white/15 animate-[splashPulse_1.7s_ease-in-out_infinite] motion-reduce:animate-none sm:h-32 sm:w-32">
          <img
            src="/assets/aistudio/MONITOR_SID_20261129_014002_0000_06116649.png"
            alt="Logo Monitoring Area 7"
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      <div className="mt-7 text-center">
        <h1 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
          Monitoring Area 7
        </h1>
        <p className="mt-2 text-sm font-medium tracking-wide text-sky-200/90">
          Memuat data...
        </p>
      </div>
    </div>
  );
};
