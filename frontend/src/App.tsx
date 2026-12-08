import { Target } from 'lucide-react'

export default function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 text-center">

      <div className="mb-6 rounded-3xl bg-violet-500/10 p-5">
        <Target size={48} className="text-violet-400" />
      </div>

      <h1 className="text-5xl font-bold tracking-tight">
        goalflow<span className="text-violet-400">.</span>
      </h1>

      <p className="mt-4 text-lg text-violet-300">
        Discipline. Accountability. Growth.
      </p>

      <p className="mt-8 text-sm text-zinc-400">
        Inspired by ISKCON's Sadhana Chart
      </p>

    </main>
  )
}
