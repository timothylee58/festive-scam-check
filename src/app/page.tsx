import { ScamChecker } from "@/components/ScamChecker";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-14">
      <ScamChecker />
    </main>
  );
}
