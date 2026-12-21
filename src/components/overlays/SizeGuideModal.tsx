import { SIZE_CHART_ROWS } from '../../data/catalog.ts';
import { useStore } from '../../context/StoreContext.tsx';
import { Modal } from '../ui/Modal.tsx';

export function SizeGuideModal() {
  const { isSizeGuideOpen, setIsSizeGuideOpen } = useStore();

  return (
    <Modal open={isSizeGuideOpen} onClose={() => setIsSizeGuideOpen(false)} title="SOLE Size Conversion Guide">
      <div className="space-y-4">
        <p className="text-[13px] leading-relaxed text-[#858585]">
          SOLE sneakers fit true to standard US sizing. If you fall between half sizes, we recommend sizing up 0.5 for Running models.
        </p>
        <div className="overflow-hidden rounded-[8px] border border-[#EAEAE7]">
          <table className="w-full text-left text-[13px] tabular-nums">
            <thead className="bg-[#F3F3F0] text-[11px] uppercase tracking-[0.08em] text-[#858585]">
              <tr>
                <th className="px-4 py-2.5">US</th>
                <th className="px-4 py-2.5">UK</th>
                <th className="px-4 py-2.5">EU</th>
                <th className="px-4 py-2.5">Foot Length</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAEAE7]">
              {SIZE_CHART_ROWS.map((r) => (
                <tr key={r.us} className="bg-white">
                  <td className="px-4 py-2.5 font-medium text-[#191919]">{r.us}</td>
                  <td className="px-4 py-2.5 text-[#858585]">{r.uk}</td>
                  <td className="px-4 py-2.5 text-[#858585]">{r.eu}</td>
                  <td className="px-4 py-2.5 text-[#191919]">{r.cm}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  );
}
