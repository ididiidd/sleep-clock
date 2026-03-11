import React, { useState, useEffect, useRef } from 'react';
import { Eye, BedDouble, Info } from 'lucide-react';

const SleepCycleClock = () => {
  const [startTime, setStartTime] = useState(22 * 60);
  const [totalCycles, setTotalCycles] = useState(5);
  const [isBiphasic, setIsBiphasic] = useState(false);
  const [firstSleepCycles, setFirstSleepCycles] = useState(2);
  const [gapDuration, setGapDuration] = useState(120);

  const CYCLE_MINUTES = 90;
  const WHITE = '#f4f4f4';
  const BLACK = '#111111';

  // AM/PM: purely for 12-hour offset
  const isPm = startTime >= 12 * 60;

  // Theme: based on real-world daylight perception
  // 06:00–17:59 → light,  18:00–05:59 → dark
  const isDark = startTime >= 18 * 60 || startTime < 6 * 60;

  const CENTER = 100;
  const SECTOR_OUTER_RADIUS = 95;
  const SECTOR_INNER_RADIUS = 20;
  const TEXT_RADIUS = 40;

  useEffect(() => {
    if (isBiphasic && firstSleepCycles >= totalCycles) {
      setFirstSleepCycles(Math.max(1, totalCycles - 1));
    }
  }, [totalCycles, isBiphasic, firstSleepCycles]);

  const formatTime = (minutes) => {
    let h = Math.floor(minutes / 60) % 24;
    let m = minutes % 60;
    if (h < 0) h += 24;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  };

  const formatDuration = (minutes) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h === 0) return `${m}m`;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  };

  const firstSleepDuration = isBiphasic ? firstSleepCycles * CYCLE_MINUTES : totalCycles * CYCLE_MINUTES;
  const firstWakeTime = (startTime + firstSleepDuration) % (24 * 60);
  const secondSleepStart = (firstWakeTime + gapDuration) % (24 * 60);
  const remainingCycles = Math.max(0, totalCycles - firstSleepCycles);
  const secondSleepDuration = remainingCycles * CYCLE_MINUTES;
  const secondWakeTime = (secondSleepStart + secondSleepDuration) % (24 * 60);
  const finalWakeTime = isBiphasic ? secondWakeTime : firstWakeTime;

  const clockRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleClockInteraction = (e) => {
    if (!clockRef.current) return;
    const rect = clockRef.current.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const x = clientX - rect.left - centerX;
    const y = clientY - rect.top - centerY;
    let angle = Math.atan2(y, x) * (180 / Math.PI) + 90;
    if (angle < 0) angle += 360;
    const minutesOnFace = Math.round((angle / 360) * 12 * 60);
    const snappedMinutes = Math.round(minutesOnFace / 15) * 15;
    let newHour = Math.floor(snappedMinutes / 60);
    const newMinute = snappedMinutes % 60;
    const isCurrentPm = startTime >= 12 * 60;
    let finalMinutes = (newHour % 12) * 60 + newMinute;
    if (isCurrentPm) finalMinutes += 12 * 60;
    setStartTime(finalMinutes);
  };

  const toggleAmPm = () => {
    setStartTime(prev => (prev + 12 * 60) % (24 * 60));
  };

  const getSectorPath = (startMins, durationMins, radius, innerRadius) => {
    const startAngle = ((startMins % 720) / 720) * 360;
    const endAngle = (((startMins + durationMins) % 720) / 720) * 360;
    let end = endAngle;
    if (end < startAngle) end += 360;
    const startRad = (startAngle - 90) * Math.PI / 180;
    const endRad = (end - 90) * Math.PI / 180;
    const x1 = CENTER + radius * Math.cos(startRad);
    const y1 = CENTER + radius * Math.sin(startRad);
    const x2 = CENTER + radius * Math.cos(endRad);
    const y2 = CENTER + radius * Math.sin(endRad);
    const x3 = CENTER + innerRadius * Math.cos(endRad);
    const y3 = CENTER + innerRadius * Math.sin(endRad);
    const x4 = CENTER + innerRadius * Math.cos(startRad);
    const y4 = CENTER + innerRadius * Math.sin(startRad);
    const largeArcFlag = end - startAngle <= 180 ? "0" : "1";
    return ["M", x1, y1, "A", radius, radius, 0, largeArcFlag, 1, x2, y2, "L", x3, y3, "A", innerRadius, innerRadius, 0, largeArcFlag, 0, x4, y4, "Z"].join(" ");
  };

  const getLabelCoords = (startMins, durationMins, radius) => {
    const startAngle = ((startMins % 720) / 720) * 360;
    let endAngle = (((startMins + durationMins) % 720) / 720) * 360;
    if (endAngle <= startAngle) endAngle += 360;
    const midAngle = (startAngle + endAngle) / 2;
    const rad = (midAngle - 90) * Math.PI / 180;
    return { x: CENTER + radius * Math.cos(rad), y: CENTER + radius * Math.sin(rad) };
  };

  const getHandCoords = (minutes, length) => {
    const angle = ((minutes % 720) / 720) * 360 - 90;
    const rad = angle * Math.PI / 180;
    return { x: CENTER + length * Math.cos(rad), y: CENTER + length * Math.sin(rad) };
  };

  const handPos = getHandCoords(startTime, 62);
  const label1 = isBiphasic ? "1st" : "Sleep";
  const label1Pos = getLabelCoords(startTime, firstSleepDuration, TEXT_RADIUS);
  const label2Pos = getLabelCoords(secondSleepStart, secondSleepDuration, TEXT_RADIUS);

  /* ── Monochrome palette — now driven by isDark ── */
  const t = {
    pageBg:       isDark ? BLACK     : WHITE,
    panelBg:      isDark ? '#1a1a1a' : '#ffffff',
    panelBorder:  isDark ? '#2a2a2a' : '#d8d8d8',
    text:         isDark ? WHITE     : BLACK,
    sub:          isDark ? '#808080' : '#666666',
    faint:        isDark ? '#444444' : '#c0c0c0',
    btnBg:        isDark ? '#2a2a2a' : '#e8e8e8',
    btnText:      isDark ? WHITE     : BLACK,
    btnActiveBg:  isDark ? WHITE     : BLACK,
    btnActiveText:isDark ? BLACK     : WHITE,
    toggleOn:     isDark ? WHITE     : BLACK,
    toggleOff:    isDark ? '#444444' : '#b0b0b0',
    toggleKnob:   isDark ? BLACK     : WHITE,
    clockFace:    isDark ? '#1a1a1a' : '#fafafa',
    clockStroke:  isDark ? '#333333' : '#d0d0d0',
    clockTickMain:isDark ? '#888888' : '#888888',
    clockTickSub: isDark ? '#333333' : '#dcdcdc',
    clockNum:     isDark ? '#666666' : '#666666',
    sectorFill:   isDark ? 'rgba(244,244,244,0.18)' : 'rgba(17,17,17,0.14)',
    sectorStroke: isDark ? 'rgba(244,244,244,0.4)'  : 'rgba(17,17,17,0.35)',
    gapFill:      isDark ? 'rgba(244,244,244,0.06)' : 'rgba(17,17,17,0.05)',
    hand:         isDark ? WHITE     : BLACK,
    handTip:      isDark ? BLACK     : WHITE,
    infoBg:       isDark ? '#1f1f1f' : '#ececec',
    infoText:     isDark ? '#aaaaaa' : '#555555',
  };

  const btn = (active = false) => ({
    background: active ? t.btnActiveBg : t.btnBg,
    color: active ? t.btnActiveText : t.btnText,
    border: 'none',
    transition: 'background 0.15s, color 0.15s',
  });

  return (
    <div
      className="min-h-screen p-4 md:p-8 font-sans flex flex-col items-center select-none"
      style={{ background: t.pageBg, color: t.text, transition: 'background 0.3s, color 0.3s' }}
    >
      <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* ═══ Left: Controls ═══ */}
        <div className="space-y-6">
          <div className="p-6 rounded-2xl" style={{ background: t.panelBg, border: `1px solid ${t.panelBorder}`, transition: 'background 0.3s' }}>
            <h1 className="text-2xl font-bold mb-6" style={{ color: t.text }}>R90 Sleep Clock</h1>


            {/* Cycle count */}
            <div className="mb-6">
              <label className="block text-sm font-medium mb-2" style={{ color: t.sub }}>How many cycles tonight?</label>
              <div className="flex items-center gap-4">
                <button onClick={() => setTotalCycles(Math.max(1, totalCycles - 1))} className="w-10 h-10 rounded-full flex items-center justify-center text-xl font-bold" style={btn()}>-</button>
                <div className="flex-1 text-center py-2 rounded-lg" style={{ background: t.pageBg, border: `1px solid ${t.panelBorder}` }}>
                  <span className="text-2xl font-bold" style={{ color: t.text }}>{totalCycles}</span>
                  <span className="text-xs block" style={{ color: t.sub }}>cycles ({formatDuration(totalCycles * CYCLE_MINUTES)})</span>
                </div>
                <button onClick={() => setTotalCycles(Math.min(10, totalCycles + 1))} className="w-10 h-10 rounded-full flex items-center justify-center text-xl font-bold" style={btn()}>+</button>
              </div>
            </div>

            {/* Biphasic toggle */}
            <div className="flex items-center justify-between p-4 rounded-xl mb-6" style={{ background: isDark ? '#222222' : '#f0f0f0', border: `1px solid ${t.panelBorder}` }}>
              <div className="flex items-center gap-3">
                <BedDouble className="w-5 h-5" style={{ color: isBiphasic ? t.text : t.sub }} />
                <div>
                  <span className="block font-medium">Biphasic Sleep</span>
                  <span className="text-xs" style={{ color: t.sub }}>Pre-industrial sleep pattern</span>
                </div>
              </div>
              <button onClick={() => setIsBiphasic(!isBiphasic)} className="relative inline-flex h-6 w-11 items-center rounded-full" style={{ background: isBiphasic ? t.toggleOn : t.toggleOff, transition: 'background 0.2s' }}>
                <span className="inline-block h-4 w-4 rounded-full" style={{ background: t.toggleKnob, transform: isBiphasic ? 'translateX(22px)' : 'translateX(4px)', transition: 'transform 0.2s' }} />
              </button>
            </div>

            {/* Biphasic details */}
            {isBiphasic && (
              <div className="space-y-4 pl-4 ml-1" style={{ borderLeft: `2px solid ${t.faint}` }}>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: t.sub }}>First sleep duration?</label>
                  <div className="flex items-center gap-4">
                    <button onClick={() => setFirstSleepCycles(Math.max(1, firstSleepCycles - 1))} className="w-8 h-8 rounded-full flex items-center justify-center font-bold" style={btn()}>-</button>
                    <div className="flex-1 text-center py-1.5 rounded-lg text-sm" style={{ background: t.pageBg, border: `1px solid ${t.panelBorder}` }}>
                      <span className="font-bold mr-2" style={{ color: t.text }}>{firstSleepCycles}</span>
                      <span style={{ color: t.sub }}>cycles ({formatDuration(firstSleepCycles * CYCLE_MINUTES)})</span>
                    </div>
                    <button onClick={() => setFirstSleepCycles(Math.min(Math.max(1, totalCycles - 1), firstSleepCycles + 1))} className="w-8 h-8 rounded-full flex items-center justify-center font-bold" style={btn()} disabled={firstSleepCycles >= totalCycles - 1}>+</button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: t.sub }}>How long do you want to stay awake?</label>
                  <div className="flex flex-wrap gap-2">
                    {[30, 60, 90, 120, 150, 180].map(mins => (
                      <button key={mins} onClick={() => setGapDuration(mins)} className="px-3 py-1.5 rounded-lg text-xs font-medium" style={btn(gapDuration === mins)}>
                        {formatDuration(mins)}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="p-3 rounded-lg text-xs flex items-start gap-2" style={{ background: t.infoBg, color: t.infoText }}>
                  <Info className="w-4 h-4 mt-0.5 shrink-0" />
                  <p>Remaining {remainingCycles > 0 ? remainingCycles : 0} cycles ({formatDuration(Math.max(0, remainingCycles * 90))}) will be scheduled for the second sleep.</p>
                </div>
              </div>
            )}
          </div>

          {/* ═══ Summary ═══ */}
          <div className="p-6 rounded-2xl" style={{ background: t.panelBg, border: `1px solid ${t.panelBorder}`, transition: 'background 0.3s' }}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: t.sub }}>Sleep Plan</h3>
              <button onClick={toggleAmPm} className="text-xs font-bold px-3 py-1.5 rounded" style={{ ...btn(), border: `1px solid ${t.panelBorder}` }}>
                {isPm ? 'PM' : 'AM'}
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center pb-3" style={{ borderBottom: `1px solid ${t.faint}` }}>
                <span>Bedtime</span>
                <span className="text-xl font-bold" style={{ color: t.text }}>{formatTime(startTime)}</span>
              </div>

              {isBiphasic && (
                <>
                  <div className="flex justify-between items-center text-sm" style={{ color: t.sub }}>
                    <span>First wake</span>
                    <span className="font-mono">{formatTime(firstWakeTime)}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm p-2 rounded" style={{ background: t.infoBg, color: t.infoText }}>
                    <div className="flex items-center gap-2">
                      <Eye className="w-3 h-3" />
                      <span>Awake</span>
                    </div>
                    <span className="font-mono">{formatTime(firstWakeTime)} - {formatTime(secondSleepStart)}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm" style={{ color: t.sub }}>
                    <span>Second sleep</span>
                    <span className="font-mono">{formatTime(secondSleepStart)}</span>
                  </div>
                </>
              )}

              <div className="flex justify-between items-center pt-2">
                <span className="font-bold">Wake up</span>
                <span className="text-2xl font-bold" style={{ color: t.text }}>{formatTime(finalWakeTime)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ═══ Right: Clock ═══ */}
        <div className="flex flex-col items-center justify-center p-8 rounded-2xl relative overflow-hidden min-h-[400px]" style={{ background: t.panelBg, border: `1px solid ${t.panelBorder}`, transition: 'background 0.3s' }}>
          <div
            className="relative w-72 h-72 md:w-96 md:h-96 cursor-pointer touch-none select-none z-10"
            onMouseDown={(e) => { e.preventDefault(); setIsDragging(true); }}
            onMouseUp={() => setIsDragging(false)}
            onMouseLeave={() => setIsDragging(false)}
            onMouseMove={(e) => isDragging && handleClockInteraction(e)}
            onTouchMove={(e) => handleClockInteraction(e)}
            onClick={handleClockInteraction}
            ref={clockRef}
          >
            <svg viewBox="0 0 200 200" className="w-full h-full">
              <defs>
                <mask id="mask-sector-1">
                  <rect x="0" y="0" width="200" height="200" fill="white" />
                  <text x={label1Pos.x} y={label1Pos.y} textAnchor="middle" dominantBaseline="middle" fill="black" fontSize="7" fontWeight="800">{label1}</text>
                </mask>
                {isBiphasic && remainingCycles > 0 && (
                  <mask id="mask-sector-2">
                    <rect x="0" y="0" width="200" height="200" fill="white" />
                    <text x={label2Pos.x} y={label2Pos.y} textAnchor="middle" dominantBaseline="middle" fill="black" fontSize="7" fontWeight="800">2nd</text>
                  </mask>
                )}
              </defs>

              <circle cx="100" cy="100" r="95" fill={t.clockFace} stroke={t.clockStroke} strokeWidth="2" />

              {[...Array(12)].map((_, i) => {
                const angle = (i * 30 - 90) * Math.PI / 180;
                const x1 = 100 + 85 * Math.cos(angle);
                const y1 = 100 + 85 * Math.sin(angle);
                const x2 = 100 + 95 * Math.cos(angle);
                const y2 = 100 + 95 * Math.sin(angle);
                const isMain = i % 3 === 0;
                return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={isMain ? t.clockTickMain : t.clockTickSub} strokeWidth={isMain ? "4" : "2"} />;
              })}

              {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((num, i) => {
                const angle = (i * 30 - 90) * Math.PI / 180;
                const x = 100 + 72 * Math.cos(angle);
                const y = 100 + 72 * Math.sin(angle);
                return <text key={i} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fill={t.clockNum} fontSize="12" fontWeight="bold">{num}</text>;
              })}

              <path d={getSectorPath(startTime, firstSleepDuration, SECTOR_OUTER_RADIUS, SECTOR_INNER_RADIUS)} fill={t.sectorFill} stroke={t.sectorStroke} strokeWidth="0.5" mask="url(#mask-sector-1)" style={{ pointerEvents: 'none' }} />

              {isBiphasic && remainingCycles > 0 && (
                <path d={getSectorPath(secondSleepStart, secondSleepDuration, SECTOR_OUTER_RADIUS, SECTOR_INNER_RADIUS)} fill={t.sectorFill} stroke={t.sectorStroke} strokeWidth="0.5" mask="url(#mask-sector-2)" style={{ pointerEvents: 'none' }} />
              )}

              {isBiphasic && (
                <path d={getSectorPath(firstWakeTime, gapDuration, SECTOR_OUTER_RADIUS - 5, SECTOR_INNER_RADIUS + 5)} fill={t.gapFill} stroke="none" style={{ pointerEvents: 'none' }} />
              )}

              <line x1="100" y1="100" x2={handPos.x} y2={handPos.y} stroke={t.hand} strokeWidth="3" strokeLinecap="round" />
              <circle cx="100" cy="100" r="5" fill={t.hand} />
              <circle cx={handPos.x} cy={handPos.y} r="4" fill={t.handTip} stroke={t.hand} strokeWidth="2" />
            </svg>
          </div>
          <p className="mt-8 text-center text-xs select-none" style={{ color: t.sub }}>Click or drag to set bedtime</p>
        </div>
      </div>
    </div>
  );
};

export default SleepCycleClock;
