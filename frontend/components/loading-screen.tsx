import Image from "next/image";

// Shown while we check the session, so the page never flashes empty.
export function LoadingScreen() {
  return (
    <div
      role="status"
      className="flex min-h-screen flex-col items-center justify-center gap-6 bg-page"
    >
      <Image
        src="/brand/amanet-listen-icon.png"
        alt=""
        width={254}
        height={143}
        preload
        className="h-12 w-auto animate-pulse"
      />
      {/* same moving bar as the search progress, it uses the slide animation in globals.css */}
      <div className="h-1 w-40 overflow-hidden rounded-full bg-tint/10">
        <div className="h-full w-1/3 animate-[slide_1.2s_ease-in-out_infinite] rounded-full bg-brand" />
      </div>
      <span className="sr-only">Loading</span>
    </div>
  );
}
