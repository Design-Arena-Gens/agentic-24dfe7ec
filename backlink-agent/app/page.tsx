'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { AutomationResponse, BacklinkResult } from '@/lib/backlinkServices';

type AutomationState = 'idle' | 'running' | 'completed';

type HistoryEntry = {
  id: string;
  createdAt: string;
  websiteUrl: string;
  anchorText: string;
  keywords: string[];
  backlinks: BacklinkResult[];
};

const HISTORY_STORAGE_KEY = 'backlink-agent-history-v1';

const opportunityLibrary = [
  {
    name: 'Product Hunt Launch',
    type: 'Community',
    url: 'https://www.producthunt.com/posts/new',
    notes: 'Submit your product page to tap into early adopter community traffic.',
  },
  {
    name: 'AlternativeTo Listing',
    type: 'Directory',
    url: 'https://alternativeto.net/register/',
    notes: 'Great for SaaS and software projects. Requires screenshots and short description.',
  },
  {
    name: 'Indie Hackers Product Update',
    type: 'Community',
    url: 'https://www.indiehackers.com/products',
    notes: 'Share roadmap updates and include backlink in the resource section.',
  },
  {
    name: 'Starter Story Directory',
    type: 'Directory',
    url: 'https://www.starterstory.com/submit',
    notes: 'Tell your founder story and get a dofollow backlink in the profile.',
  },
  {
    name: 'BetaList',
    type: 'Launch',
    url: 'https://betalist.com/submit',
    notes: 'Ideal for pre-launch products looking for early beta users.',
  },
];

function createHistoryId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `history-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function Home() {
  const [form, setForm] = useState({
    websiteUrl: '',
    anchorText: '',
    keywords: '',
    description: '',
    contentTone: 'press',
    industry: '',
  });
  const [automationState, setAutomationState] =
    useState<AutomationState>('idle');
  const [result, setResult] = useState<AutomationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return;

    try {
      const parsed = JSON.parse(raw) as HistoryEntry[];
      setHistory(parsed);
    } catch {
      window.localStorage.removeItem(HISTORY_STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    if (!history.length) return;
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
  }, [history]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAutomationState('running');
    setError(null);

    const payload = {
      websiteUrl: form.websiteUrl.trim(),
      anchorText: form.anchorText.trim(),
      keywords: form.keywords
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean),
      description: form.description.trim() || undefined,
      contentTone: form.contentTone as 'press' | 'blog' | 'directory' | 'social',
      industry: form.industry.trim() || undefined,
    };

    try {
      const response = await fetch('/api/automation', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error ?? 'Automation failed');
      }

      const data = (await response.json()) as AutomationResponse;
      setResult(data);
      setHistory((prev) => [
        {
          id: createHistoryId(),
          createdAt: data.summary.createdAt,
          websiteUrl: payload.websiteUrl,
          anchorText: payload.anchorText,
          keywords: payload.keywords,
          backlinks: data.summary.backlinks,
        },
        ...prev,
      ]);
      setAutomationState('completed');
    } catch (automationError) {
      const message =
        automationError instanceof Error
          ? automationError.message
          : 'Unexpected error';
      setError(message);
      setAutomationState('idle');
    }
  };

  const successfulLinks = useMemo(() => {
    if (!result) return [];
    return result.results.filter(
      (item) => item.status === 'success' && item.url,
    );
  }, [result]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-8 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-semibold text-emerald-400">
              Backlink Automation Agent
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-white md:text-3xl">
              Launch automated backlink campaigns in minutes
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Configure your target URL, keywords, and let the agent syndicate
              unique content to multiple high-signal services automatically.
            </p>
          </div>
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
            <p className="font-semibold uppercase tracking-wide">Status</p>
            <p className="mt-1">
              {automationState === 'running'
                ? 'Automation in progress…'
                : automationState === 'completed'
                  ? 'Last run completed'
                  : 'Awaiting configuration'}
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto grid min-h-[70vh] max-w-6xl grid-cols-1 gap-8 px-6 py-12 lg:grid-cols-[2fr,1fr]">
        <section className="space-y-6">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-[0_0_60px_-30px_rgba(16,185,129,0.6)]"
          >
            <div className="grid gap-5 md:grid-cols-2">
              <label className="flex flex-col gap-2 text-sm">
                <span className="font-medium text-slate-200">
                  Target Website URL
                </span>
                <input
                  required
                  type="url"
                  value={form.websiteUrl}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      websiteUrl: event.target.value,
                    }))
                  }
                  placeholder="https://yourdomain.com"
                  className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-400"
                />
              </label>

              <label className="flex flex-col gap-2 text-sm">
                <span className="font-medium text-slate-200">Anchor text</span>
                <input
                  required
                  value={form.anchorText}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      anchorText: event.target.value,
                    }))
                  }
                  placeholder="Growth marketing playbook"
                  className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-400"
                />
              </label>

              <label className="flex flex-col gap-2 text-sm md:col-span-2">
                <span className="font-medium text-slate-200">Keywords</span>
                <input
                  required
                  value={form.keywords}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      keywords: event.target.value,
                    }))
                  }
                  placeholder="growth marketing, seo automation, demand gen"
                  className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-400"
                />
                <span className="text-xs text-slate-400">
                  Separate keywords with commas. The agent will generate
                  variation tags for distribution.
                </span>
              </label>

              <label className="flex flex-col gap-2 text-sm md:col-span-2">
                <span className="font-medium text-slate-200">Narrative</span>
                <textarea
                  value={form.description}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      description: event.target.value,
                    }))
                  }
                  rows={3}
                  placeholder="Share a concise positioning statement, core value prop, and call-to-action."
                  className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-400"
                />
              </label>

              <label className="flex flex-col gap-2 text-sm">
                <span className="font-medium text-slate-200">
                  Content tone
                </span>
                <select
                  value={form.contentTone}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      contentTone: event.target.value,
                    }))
                  }
                  className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-400"
                >
                  <option value="press">Press release</option>
                  <option value="blog">Blog editorial</option>
                  <option value="directory">Directory listing</option>
                  <option value="social">Social spotlight</option>
                </select>
              </label>

              <label className="flex flex-col gap-2 text-sm">
                <span className="font-medium text-slate-200">
                  Industry context
                </span>
                <input
                  value={form.industry}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      industry: event.target.value,
                    }))
                  }
                  placeholder="SaaS, e-commerce, agency..."
                  className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-400"
                />
              </label>
            </div>

            <div className="mt-6 flex flex-col gap-4 border-t border-slate-800 pt-4 md:flex-row md:items-center md:justify-between">
              <p className="text-xs text-slate-400">
                The agent will syndicate unique HTML and Markdown assets,
                capture the resulting backlinks, and ping search engines for
                faster indexing.
              </p>
              <button
                type="submit"
                disabled={automationState === 'running'}
                className="inline-flex items-center justify-center rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-emerald-500/60"
              >
                {automationState === 'running'
                  ? 'Running automation…'
                  : 'Run automation'}
              </button>
            </div>
          </form>

          {error ? (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
              {error}
            </div>
          ) : null}

          {result ? (
            <div className="space-y-6">
              <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
                <h2 className="text-lg font-semibold text-white">
                  Automation summary
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  {result.summary.successCount} actions succeeded ·{' '}
                  {result.summary.failureCount} actions failed
                </p>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {result.results.map((item) => (
                    <article
                      key={`${item.service}-${item.url ?? item.notes}`}
                      className="rounded-lg border border-slate-800 bg-slate-950/60 p-4"
                    >
                      <p className="text-sm font-semibold text-white">
                        {item.service}
                      </p>
                      <p
                        className={`mt-2 text-xs ${
                          item.status === 'success'
                            ? 'text-emerald-300'
                            : 'text-amber-200'
                        }`}
                      >
                        {item.status === 'success' ? 'Completed' : 'Attention'}
                      </p>
                      <p className="mt-2 break-all text-xs text-slate-300">
                        {item.url ?? item.notes}
                      </p>
                    </article>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
                <h3 className="text-lg font-semibold text-white">
                  Recommended follow-up
                </h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-300">
                  {result.nextSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ul>
              </section>
            </div>
          ) : null}
        </section>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
            <h2 className="text-lg font-semibold text-white">Run history</h2>
            {history.length === 0 ? (
              <p className="mt-2 text-sm text-slate-400">
                Automations will appear here once completed. Use history entries
                to track backlink velocity.
              </p>
            ) : (
              <ul className="mt-4 space-y-4 text-sm">
                {history.slice(0, 5).map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-lg border border-slate-800 bg-slate-950/60 p-4"
                  >
                    <p className="font-semibold text-white">{entry.websiteUrl}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {new Date(entry.createdAt).toLocaleString()}
                    </p>
                    <p className="mt-2 text-xs text-slate-300">
                      Keywords: {entry.keywords.join(', ')}
                    </p>
                    {entry.backlinks.length ? (
                      <div className="mt-3 space-y-1">
                        {entry.backlinks.map((link) => (
                          <a
                            key={link.url}
                            href={link.url}
                            target="_blank"
                            rel="noreferrer"
                            className="block text-xs text-emerald-300 underline transition hover:text-emerald-200"
                          >
                            {link.url}
                          </a>
                        ))}
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
            <h2 className="text-lg font-semibold text-white">
              Manual opportunity stack
            </h2>
            <p className="mt-2 text-xs text-slate-400">
              Layer these submissions after automation runs to diversify your
              backlink mix.
            </p>
            <div className="mt-4 space-y-3">
              {opportunityLibrary.map((item) => (
                <a
                  key={item.name}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-lg border border-slate-800 bg-slate-950/60 p-4 transition hover:border-emerald-400/60 hover:bg-slate-900"
                >
                  <p className="text-sm font-semibold text-white">
                    {item.name}
                  </p>
                  <p className="text-xs text-emerald-300">{item.type}</p>
                  <p className="mt-2 text-xs text-slate-300">{item.notes}</p>
                </a>
              ))}
            </div>
          </section>

          {successfulLinks.length ? (
            <section className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-sm text-emerald-100">
              <h2 className="text-lg font-semibold text-emerald-200">
                Latest live backlinks
              </h2>
              <ul className="mt-3 space-y-2">
                {successfulLinks.map((link) => (
                  <li key={link.url}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noreferrer"
                      className="break-all underline transition hover:text-emerald-50"
                    >
                      {link.url}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </aside>
      </main>
    </div>
  );
}
