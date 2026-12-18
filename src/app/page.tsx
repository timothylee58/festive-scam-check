import { ScamChecker } from "@/components/ScamChecker";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6 sm:py-16">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-semibold uppercase tracking-widest text-red-700">🎄 Festive Scam Check</p>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          Got a &ldquo;your parcel is on hold&rdquo; text? Check it before you tap.
        </h1>
        <p className="max-w-2xl text-zinc-600">
          Upload a screenshot of a suspicious delivery SMS, gift-card email or parcel notice. An AI model reads it and
          tells you if it looks like a scam, and why.
        </p>
      </header>
      <ScamChecker />
    </main>
  );
}
