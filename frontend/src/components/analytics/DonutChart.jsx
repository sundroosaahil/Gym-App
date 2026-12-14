import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

// Donut chart built from plain SVG circles using stroke-dasharray —
// tap-based interactivity for mobile + clickable legend + optional dashboard deep-link.
function DonutChart({ data }) {
  const [selected, setSelected] = useState(null);

  const total = data.reduce((sum, d) => sum + d.value, 0);
  const radius = 70;
  const strokeWidth = 26;
  const circumference = 2 * Math.PI * radius;

  const slices = data.reduce((acc, d, i) => {
    const startPercent = acc.length > 0 ? acc[acc.length - 1].endPercent : 0;
    const percent = total > 0 ? d.value / total : 0;
    acc.push({
      ...d,
      index: i,
      percent,
      startPercent,
      endPercent: startPercent + percent
    });
    return acc;
  }, []);

  const activeSlice = selected !== null ? data[selected] : null;
  const centerLabel = activeSlice ? activeSlice.label : 'Total';
  const centerValue = activeSlice ? activeSlice.value : total;
  const centerPercent = activeSlice && total > 0 ? Math.round((activeSlice.value / total) * 100) : null;

  if (total === 0) {
    return <p className="text-sm text-[#666] text-center py-8">No member data yet.</p>;
  }

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative shrink-0" style={{ width: 180, height: 180 }}>
        <svg viewBox="0 0 180 180" className="-rotate-90" width="180" height="180">
          {slices.map((d) => {
            if (d.value === 0) return null;
            const dashLength = d.percent * circumference;
            const dashOffset = -(d.startPercent * circumference);
            const isDimmed = selected !== null && selected !== d.index;

            return (
              <circle
                key={d.index}
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke={d.color}
                strokeWidth={selected === d.index ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={`${dashLength} ${circumference - dashLength}`}
                strokeDashoffset={dashOffset}
                opacity={isDimmed ? 0.3 : 1}
                style={{ transition: 'all 0.25s ease', cursor: 'pointer' }}
                onClick={() => setSelected(selected === d.index ? null : d.index)}
              />
            );
          })}
        </svg>
        <div
          onClick={() => setSelected(null)}
          className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer"
        >
          <span className="text-2xl font-black text-white">{centerValue}</span>
          <span className="text-[10px] text-[#999] uppercase tracking-wide">{centerLabel}</span>
          {centerPercent !== null && (
            <span className="text-[10px] font-bold" style={{ color: activeSlice.color }}>
              {centerPercent}%
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2 w-full sm:flex-1">
        {data.map((d, i) => {
          const percent = total > 0 ? Math.round((d.value / total) * 100) : 0;
          return (
            <button
              key={i}
              type="button"
              onClick={() => setSelected(selected === i ? null : i)}
              className={`flex items-center justify-between gap-4 px-2.5 py-1.5 rounded-lg transition-colors ${
                selected === i ? 'bg-[#222]' : 'hover:bg-white/[0.04]'
              }`}
            >
              <span className="flex items-center gap-2 text-sm text-white">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                {d.label}
              </span>
              <span className="text-xs text-[#999]">{d.value} · {percent}%</span>
            </button>
          );
        })}

        {activeSlice?.filterKey && (
          <Link
            to={`/admin?filter=${activeSlice.filterKey}`}
            className="mt-1 inline-flex items-center gap-1.5 self-start px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-[#F2C230] hover:text-[#C6FF3D] transition-colors"
          >
            View {activeSlice.label} in Dashboard
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>
    </div>
  );
}

export default DonutChart;
