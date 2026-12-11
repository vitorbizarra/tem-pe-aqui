import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-10">
      <h1 className="text-2xl font-bold text-leaf-900">Página não encontrada</h1>
      <p className="text-ink-muted">
        O endereço pode estar errado, ou o pé pode ter sido removido ou estar em revisão.
      </p>
      <Link href="/mapa" className="font-semibold text-leaf-700 underline">
        Voltar para o mapa
      </Link>
    </div>
  );
}
