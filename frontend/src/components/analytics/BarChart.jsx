import { useEffect, useRef, useState } from 'react';
import { useInView } from '../../hooks/useInView';

// Reusable bar chart — takes data as [{ label, value }, ...].
// On phones, bars keep a fixed width with horizontal swipe so labels don't
// collide; on tablet/desktop (sm+), bars expand evenly across the card so
// 12 months are visible at once without scrolling.
function BarChart({
  data,
  color = '#F2C230',
  highlightColor = '#C6FF3D',
  highlightLast = false,
  formatValue = (v) => v,
  formatTooltip
}) {
  const [inViewRef, isInView] = useInView({ threshold: 0.2 });
  const scrollRef = useRef(null);
  const [activeIdx, setActiveIdx] = useState(null);
  const max = Math.max(...data.map((d) => d.value), 1);
  const showScrollHint = data.length > 6;
  const tooltipFormatter = formatTooltip || formatValue;

  // On mount, jump the scroll position to the right edge so the most recent
  // bar (today/this month) is visible on mobile without having to scroll.
  useEffect(() => {
    if (scrollRef.current && highlightLast) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, [highlightLast, data.length]);

  const activeItem = activeIdx !== null ? data[activeIdx] : null;

  return (
    <div>
      {activeItem && (
        <div className="mb-2 flex items-center justify-between rounded-lg border border-white/10 bg-[#111] px-2.5 py-1 text-xs">
          <span className="font-bold uppercase tracking-wide text-[#999]">{activeItem.label}</span>
          <span className="font-black text-[#F2C230]">{tooltipFormatter(activeItem.value)}</span>
        </div>
      )}
      <div
        ref={scrollRef}
        className="no-scrollbar overflow-x-auto -mx-1 px-1 scroll-smooth"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <div ref={inViewRef} className="flex items-end gap-1.5 h-48 w-max sm:w-full">
          {data.map((d, i) => {
            const heightPercent = (d.value / max) * 100;
            const isLast = highlightLast && i === data.length - 1;
            const barColor = isLast ? highlightColor : color;
            const isActive = activeIdx === i;

            return (
              <div
                key={i}
                title={`${d.label}: ${tooltipFormatter(d.value)}`}
                onMouseEnter={() => setActiveIdx(i)}
                onMouseLeave={() => setActiveIdx(null)}
                onClick={() => setActiveIdx((cur) => (cur === i ? null : i))}
                className="group flex flex-col items-center gap-1.5 h-full justify-end w-11 shrink-0 sm:w-auto sm:flex-1 sm:min-w-0 cursor-pointer"
              >
                <span
                  className={`text-[10px] sm:text-[11px] font-bold whitespace-nowrap transition-colors ${
                    isLast
                      ? 'text-[#C6FF3D]'
                      : isActive
                        ? 'text-[#F2C230]'
                        : 'text-[#999] group-hover:text-[#F2C230]'
                  }`}
                >
                  {d.value > 0 ? formatValue(d.value) : ''}
                </span>
                <div className="w-full h-full flex items-end">
                  <div
                    style={{
                      height: isInView ? `${heightPercent}%` : '0%',
                      backgroundColor: barColor,
                      transitionDelay: `${i * 40}ms`,
                      boxShadow: isLast ? `0 0 12px ${highlightColor}66` : 'none'
                    }}
                    className={`w-full rounded-t transition-all duration-700 ease-out min-h-[2px] group-hover:brightness-110 ${
                      isActive ? 'brightness-110 ring-1 ring-white/40' : ''
                    }`}
                  />
                </div>
                <span
                  className={`text-[9px] sm:text-[10px] uppercase tracking-wide ${
                    isLast ? 'text-[#C6FF3D] font-bold' : 'text-[#666]'
                  }`}
                >
                  {d.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      {showScrollHint && (
        <p className="sm:hidden text-[10px] text-[#555] text-center mt-2">← swipe to see more →</p>
      )}
    </div>
  );
}

export default BarChart;
