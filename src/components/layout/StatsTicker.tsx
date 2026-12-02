import React from 'react';

const stats = [
  { label: 'THÀNH VIÊN ĐĂNG KÝ', value: 'CỘNG ĐỒNG VIỆT', color: 'text-gt-cyan' },
  { label: 'PHÒNG VOICE LIVEKIT', value: 'HOẠT ĐỘNG 24/7', color: 'text-gt-green' },
  { label: 'TỰA GAME HỖ TRỢ', value: 'VALORANT · LMHT · LIÊN QUÂN · FREE FIRE', color: 'text-gt-yellow' },
  { label: 'ĐÁNH GIÁ UY TÍN', value: 'MINH BẠCH', color: 'text-gt-cyan' },
  { label: 'NẠP VÍ VIETQR', value: 'PAYOS 24/7', color: 'text-gt-green' },
];

export default function StatsTicker() {
  return (
    <div className="w-full bg-[#0B1220] border-y border-gt-border/80 overflow-hidden py-3 relative shadow-[0_0_20px_rgba(0,0,0,0.5)]">
      <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-gt-bg to-transparent z-10 pointer-events-none"></div>
      <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-gt-bg to-transparent z-10 pointer-events-none"></div>

      <div className="flex whitespace-nowrap animate-ticker font-mono text-xs uppercase tracking-widest text-gt-text-dim items-center select-none">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex items-center shrink-0">
            {stats.map((stat, j) => (
              <div key={j} className="flex items-center mx-5 group cursor-default">
                <span className="w-1.5 h-1.5 rounded-full bg-gt-cyan/50 mr-2 group-hover:bg-gt-cyan group-hover:scale-125 transition-all"></span>
                <span className="text-gt-text-dim mr-2 group-hover:text-white transition-colors">{stat.label}:</span>
                <span className={`font-bold ${stat.color} tracking-wider font-orbitron text-[11px]`}>{stat.value}</span>
                <span className="text-gt-border-bright mx-4 text-xs font-mono">◆</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
