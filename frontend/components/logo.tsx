import Image from "next/image";

import { cn } from "@/lib/utils";

// The logo text is white, so light mode gets a copy with dark text.
export function Logo({
  className,
  preload,
}: {
  className?: string;
  preload?: boolean;
}) {
  return (
    <>
      <Image
        src="/brand/amanet-listen-logo-dark.png"
        alt="Amanet Listen"
        width={940}
        height={216}
        preload={preload}
        className={cn(className, "dark:hidden")}
      />
      <Image
        src="/brand/amanet-listen-logo.png"
        alt="Amanet Listen"
        width={940}
        height={216}
        preload={preload}
        className={cn(className, "hidden dark:block")}
      />
    </>
  );
}
