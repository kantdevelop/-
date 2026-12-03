import { Check, Image as ImageIcon, Lock } from 'lucide-react';

export function PhoneMockup() {
  return (
    <div aria-hidden="true" className="relative mx-auto w-[280px] select-none">
      <div className="absolute -inset-6 -z-10 rounded-[3rem] bg-primary/10 blur-2xl" />
      <div className="rounded-[2.5rem] border-8 border-foreground/90 bg-background shadow-2xl">
        <div className="relative flex h-[520px] flex-col overflow-hidden rounded-[2rem]">
          <div className="absolute top-2 left-1/2 h-5 w-24 -translate-x-1/2 rounded-full bg-foreground/90" />

          <div className="flex items-center gap-3 border-b border-border bg-card px-4 pt-9 pb-3">
            <span className="grid size-9 place-items-center rounded-full bg-secondary text-sm font-semibold text-primary">
              U
            </span>
            <div className="min-w-0">
              <p className="m-0 truncate text-sm font-semibold">Unknown</p>
              <p className="m-0 text-[11px] text-muted-foreground">online</p>
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-3 bg-[#efe7f7] px-3 py-4">
            <p className="m-0 self-start rounded-2xl rounded-tl-sm bg-card px-3 py-2 text-xs text-foreground shadow-sm">
              Hey, did you see this?
            </p>

            <div className="w-[85%] self-start overflow-hidden rounded-2xl rounded-tl-sm bg-card p-1.5 shadow-sm">
              <div className="grid h-28 place-items-center rounded-xl bg-gradient-to-br from-violet-300 to-violet-500">
                <ImageIcon className="size-8 text-white/80" />
              </div>
              <div className="flex items-center justify-between gap-2 px-1.5 pt-2 pb-1">
                <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Lock className="size-3" />1 photo · View once
                </span>
              </div>
            </div>

            <div className="mt-2 w-[88%] self-end rounded-2xl rounded-br-sm bg-[#d9fdd3] px-3 py-2 text-xs text-foreground shadow-sm">
              <p className="m-0">Captured. Saved before it disappeared.</p>
              <p className="m-0 mt-1 text-right text-[10px] text-emerald-800">delivered</p>
            </div>
          </div>

          <div className="flex items-center gap-2 border-t border-border bg-card px-3 py-2">
            <span className="h-8 flex-1 rounded-full bg-secondary" />
            <span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground">
              <Check className="size-4" />
            </span>
          </div>
        </div>
      </div>

      <div className="absolute -right-2 bottom-16 flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 shadow-lg sm:-right-6">
        <span className="grid size-7 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
          <Check className="size-4" />
        </span>
        <span className="text-xs font-medium">Saved to your chat</span>
      </div>
    </div>
  );
}
