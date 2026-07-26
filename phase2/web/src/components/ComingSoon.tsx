import { type LucideIcon } from "lucide-react";

export default function ComingSoon({
  icon: Icon,
  title,
  body,
  eta,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  eta: string;
}) {
  return (
    <div className="mx-auto max-w-xl px-4 py-28 text-center animate-rise">
      <div className="mx-auto h-16 w-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
        <Icon className="h-8 w-8" aria-hidden />
      </div>
      <h1 className="mt-6 font-display text-3xl font-bold">{title}</h1>
      <p className="mt-4 text-foreground/65 leading-relaxed">{body}</p>
      <span className="mt-6 inline-block rounded-full border border-border bg-white px-4 py-1.5 text-sm font-semibold text-accent">
        {eta}
      </span>
    </div>
  );
}
