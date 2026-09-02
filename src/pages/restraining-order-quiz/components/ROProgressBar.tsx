interface ROProgressBarProps {
  current: number;
  total: number;
  stepLabel: string;
}

const ROProgressBar = ({ current, total, stepLabel }: ROProgressBarProps) => {
  const pct = Math.round((current / total) * 100);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-gray-400">{stepLabel}</span>
        <span className="text-xs font-semibold text-gray-400">{pct}%</span>
      </div>
      <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-[#00cfff] rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        ></div>
      </div>
    </div>
  );
};

export default ROProgressBar;
