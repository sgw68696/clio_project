interface ServiceIntroBandProps {
  eyebrow: string;
  heading: string;
  body: string;
  points: string[];
  note?: string;
}

const ServiceIntroBand = ({ eyebrow, heading, body, points, note }: ServiceIntroBandProps) => {
  return (
    <section className="w-full bg-white px-6 lg:px-10 py-14">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-10 lg:gap-14 items-center">
        <div>
          <p className="text-[10px] font-black tracking-[0.2em] uppercase text-[#009ab8] mb-3">
            {eyebrow}
          </p>
          <h2 className="text-2xl lg:text-3xl font-black text-gray-900 leading-tight">{heading}</h2>
          <p className="text-sm text-gray-600 leading-relaxed mt-4">{body}</p>
          {note && (
            <p className="text-xs text-gray-500 leading-relaxed mt-3">{note}</p>
          )}
        </div>

        <div className="rounded-2xl bg-[#f7fdff] border border-[#00cfff]/25 p-6">
          <p className="text-[10px] font-black tracking-widest uppercase text-gray-400 mb-4">
            In plain English
          </p>
          <ul className="flex flex-col gap-2.5">
            {points.map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <i className="ri-check-line text-[#009ab8] text-sm flex-shrink-0 mt-0.5"></i>
                <span className="text-xs text-gray-700 leading-relaxed">{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default ServiceIntroBand;