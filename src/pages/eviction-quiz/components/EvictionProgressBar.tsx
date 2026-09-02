interface EvictionProgressBarProps {
  current: number;
  total: number;
  stepLabel?: string;
}

const EvictionProgressBar = ({ current, total, stepLabel }: EvictionProgressBarProps) => {
  const pct = Math.round((current / total) * 100);

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-gray-400 tracking-wide uppercase">
          {stepLabel ?? `Step ${current} of ${total}`}
        </span>
        <span className="text-xs font-black text-[#00cfff]">{pct}%</span>
      </div>
      <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-[#00cfff] rounded-full transition-all duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex items-center gap-1.5 mt-3">
        {Array.from({ length: total }).map((_, i) => (
          <div
            key={i}
            className={`h-1 rounded-full flex-1 transition-all duration-300 ${
              i < current ? 'bg-[#00cfff]' : 'bg-gray-100'
            }`}
          />
        ))}
      </div>
    </div>
  );
};

export default EvictionProgressBar;
