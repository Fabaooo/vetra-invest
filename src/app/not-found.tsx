import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center">
      <h1 className="text-xl font-bold">Página não encontrada</h1>
      <Link href="/" className="mt-3 inline-block text-brand hover:underline">
        Voltar ao mercado
      </Link>
    </div>
  );
}
