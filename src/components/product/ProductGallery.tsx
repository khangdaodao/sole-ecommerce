import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react';
import { Modal } from '../ui/Modal.tsx';

interface ProductGalleryProps {
  images: string[];
  productName: string;
}

export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  const safeIdx = activeIdx < images.length ? activeIdx : 0;
  const currentImg = images[safeIdx] ?? images[0];

  const prev = () => setActiveIdx((i) => (i - 1 + images.length) % images.length);
  const next = () => setActiveIdx((i) => (i + 1) % images.length);

  return (
    <div className="flex flex-col gap-3.5">
      <div className="relative aspect-square w-full overflow-hidden rounded-[8px] bg-[#F3F3F0]">
        <AnimatePresence mode="wait">
          <motion.img
            key={currentImg}
            src={currentImg}
            alt={`${productName} view ${safeIdx + 1}`}
            initial={{ opacity: 0.4 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0.4 }}
            transition={{ duration: 0.25 }}
            className="h-full w-full cursor-zoom-in object-cover"
            onClick={() => setZoomOpen(true)}
          />
        </AnimatePresence>

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous product image"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2.5 text-[#191919] shadow-sm transition-colors hover:bg-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next product image"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2.5 text-[#191919] shadow-sm transition-colors hover:bg-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => setZoomOpen(true)}
          aria-label="Zoom product image"
          className="absolute bottom-3.5 right-3.5 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[12px] font-medium text-[#191919] shadow-sm hover:bg-white"
        >
          <ZoomIn className="h-3.5 w-3.5" /> Zoom
        </button>
      </div>

      <div className="grid grid-cols-4 gap-3">
        {images.map((img, idx) => (
          <button
            key={img + idx}
            type="button"
            onClick={() => setActiveIdx(idx)}
            aria-label={`View angle ${idx + 1}`}
            className={`aspect-square overflow-hidden rounded-[6px] border bg-[#F3F3F0] transition-all ${
              idx === safeIdx ? 'border-[#191919] ring-1 ring-[#191919]' : 'border-[#EAEAE7] opacity-80 hover:opacity-100'
            }`}
          >
            <img src={img} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>

      <Modal open={zoomOpen} onClose={() => setZoomOpen(false)} title={`${productName} — Studio Zoom`} maxWidthClass="max-w-3xl">
        <div className="space-y-4">
          <div className="aspect-square max-h-[65vh] w-full overflow-hidden rounded-[8px] bg-[#F3F3F0]">
            <img src={currentImg} alt={`${productName} zoomed`} className="h-full w-full object-contain" />
          </div>
          {images.length > 1 && (
            <div className="flex justify-center gap-2">
              {images.map((img, idx) => (
                <button
                  key={img + idx}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`h-14 w-14 overflow-hidden rounded-[4px] border ${
                    idx === safeIdx ? 'border-[#191919]' : 'border-[#EAEAE7] opacity-70'
                  }`}
                >
                  <img src={img} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
