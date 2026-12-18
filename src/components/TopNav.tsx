import { Star } from 'lucide-react';

interface TopNavProps {
  onOpenSeo: () => void;
}

export function TopNav({ onOpenSeo }: TopNavProps) {
  return (
    <header className="sticky top-0 z-40 h-16 border-b-[3px] border-[#33272A] bg-[#FFF6E9] px-4 md:px-6 flex items-center justify-between gap-6">
      {/* Zone 1: Brand wordmark */}
      <a
        href="#top"
        className="disp flex items-center gap-2 font-extrabold text-lg text-[#33272A] whitespace-nowrap shrink-0"
      >
        <Star className="w-6 h-6 fill-[#FFC93C] text-[#33272A]" strokeWidth={2.5} />
        <span>Radical Car Studio</span>
      </a>

      {/* Zone 2: Clean single-line text nav links */}
      <nav className="hidden md:flex items-center gap-6 text-sm font-bold text-[#5A4A4E]">
        <a href="#studio" className="hover:text-[#12B5B0] transition-colors whitespace-nowrap shrink-0">
          Estúdio
        </a>
        <a href="#tutorial" className="hover:text-[#12B5B0] transition-colors whitespace-nowrap shrink-0">
          Tutorial
        </a>
        <a href="#modelos" className="hover:text-[#12B5B0] transition-colors whitespace-nowrap shrink-0">
          Modelos
        </a>
        <button
          type="button"
          onClick={onOpenSeo}
          className="hover:text-[#12B5B0] transition-colors whitespace-nowrap shrink-0 font-bold"
        >
          SEO Kids
        </button>
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onOpenSeo}
          className="clay-btn bg-[#FFC93C] text-[#33272A] text-sm px-4 py-2"
        >
          Gerar SEO
        </button>
      </div>
    </header>
  );
}
