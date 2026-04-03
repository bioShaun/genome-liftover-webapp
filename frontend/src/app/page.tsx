import { LiftoverWorkspace } from "@/components/liftover-workspace";

export default function Home() {
  return (
    <main className="min-h-screen bg-background border-t-8 border-t-primary/90">
      <div className="mx-auto max-w-screen-2xl py-6 md:py-12">
        <LiftoverWorkspace />
      </div>
    </main>
  );
}
