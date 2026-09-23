import Image from 'next/image';
import { cn } from '@/lib/utils';

type BrandLogoProps = {
    tone?: 'light' | 'dark';
    compact?: boolean;
    className?: string;
};

export function BrandLogo({ tone = 'light', compact = false, className }: BrandLogoProps) {
    const isLight = tone === 'light';

    return (
        <div className={cn('flex items-center gap-3', className)}>
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white p-2 shadow-sm">
                <Image src="/icon.svg" alt="" width={28} height={28} priority />
            </div>
            {!compact && (
                <div className="min-w-0 leading-none">
                    <p className={cn('text-base font-bold tracking-tight', isLight ? 'text-white' : 'text-[#03233A]')}>
                        Nexvia
                    </p>
                    <p className={cn('mt-1 text-[10px] font-semibold uppercase tracking-[0.14em]', isLight ? 'text-white/65' : 'text-[#03233A]/60')}>
                        Customer Area
                    </p>
                </div>
            )}
        </div>
    );
}
