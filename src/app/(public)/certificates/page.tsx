import type { Route } from "next";
import Link from "next/link";
import { ArrowRight, ExternalLink, Globe, Search } from "lucide-react";
import { Badge, Button, GlassPanel, Input, SectionHeading } from "@/components/ui";
import { getCertificates } from "@/lib/api/operations";

type CertificatesPageProps = {
  searchParams: Promise<{
    q?: string;
    provider?: string;
  }>;
};

export default async function CertificatesPage({ searchParams }: CertificatesPageProps) {
  const params = await searchParams;
  const q = params.q?.trim().toLowerCase() ?? "";
  const provider = params.provider?.trim() ?? "";
  const certificates = await getCertificates();

  const providers = Array.from(new Set(certificates.map((item) => item.provider)));
  const filtered = certificates.filter((certificate) => {
    const matchesProvider = provider ? certificate.provider === provider : true;
    const matchesQuery = q
      ? [certificate.name, certificate.code, certificate.provider, certificate.category]
          .join(" ")
          .toLowerCase()
          .includes(q)
      : true;
    return matchesProvider && matchesQuery;
  });

  return (
    <main className="mx-auto max-w-7xl px-6 py-10 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge tone="violet">Certificate catalog</Badge>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-white">
            Browse certifications and open their official pages
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-slate-300">
            Use this catalog to explore supported certification tracks, compare providers, and navigate
            directly to the official certification website before you register.
          </p>
        </div>
        <Button asChild variant="secondary">
          <Link href="/register">
            Continue to registration
            <ArrowRight className="ml-2 size-4" />
          </Link>
        </Button>
      </div>

      <GlassPanel className="mt-8 p-6">
        <form className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr_auto]">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-200">Search certificates</span>
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input name="q" defaultValue={params.q ?? ""} placeholder="Search by code, provider, or category" className="pl-10" />
            </div>
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-200">Provider</span>
            <select
              name="provider"
              defaultValue={provider}
              className="w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-sky-400/60"
            >
              <option value="">All providers</option>
              {providers.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <Button type="submit" className="w-full">
              Filter catalog
            </Button>
          </div>
        </form>

        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            href="/certificates"
            className={`rounded-full px-3 py-1.5 text-sm transition ${
              !provider ? "bg-sky-500/20 text-sky-200" : "bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            All
          </Link>
          {providers.map((item) => {
            const href = `/certificates?provider=${encodeURIComponent(item)}` as Route;
            const active = provider === item;
            return (
              <Link
                key={item}
                href={href}
                className={`rounded-full px-3 py-1.5 text-sm transition ${
                  active ? "bg-sky-500/20 text-sky-200" : "bg-white/5 text-slate-300 hover:bg-white/10"
                }`}
              >
                {item}
              </Link>
            );
          })}
        </div>
      </GlassPanel>

      <section className="mt-10">
        <SectionHeading
          eyebrow="Supported tracks"
          title={`${filtered.length} certificates available`}
          description="Each card includes the provider, level, category, and a direct link to the official certificate page."
        />
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((certificate) => (
            <GlassPanel key={certificate.id} className="flex h-full flex-col p-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="sky">{certificate.provider}</Badge>
                <Badge tone="violet">{certificate.level}</Badge>
              </div>
              <h2 className="mt-4 text-xl font-semibold text-white">{certificate.name}</h2>
              <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-300">
                <span className="rounded-full border border-white/10 bg-slate-950/30 px-3 py-1">{certificate.code}</span>
                <span className="rounded-full border border-white/10 bg-slate-950/30 px-3 py-1">{certificate.category}</span>
              </div>
              <p className="mt-4 flex-1 text-sm leading-6 text-slate-400">{certificate.summary}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild>
                  <a href={certificate.official_url} target="_blank" rel="noreferrer">
                    Official website
                    <ExternalLink className="ml-2 size-4" />
                  </a>
                </Button>
                <Button asChild variant="ghost">
                  <Link
                    href={
                      `/register?certificate=${encodeURIComponent(`${certificate.code} - ${certificate.name}`)}` as Route
                    }
                  >
                    Use in registration
                  </Link>
                </Button>
              </div>
            </GlassPanel>
          ))}
        </div>
        {!filtered.length ? (
          <GlassPanel className="mt-6 p-6">
            <div className="flex items-center gap-3 text-slate-300">
              <Globe className="size-5 text-sky-300" />
              <p>No certificates matched the current filter. Try a broader provider or search term.</p>
            </div>
          </GlassPanel>
        ) : null}
      </section>
    </main>
  );
}
