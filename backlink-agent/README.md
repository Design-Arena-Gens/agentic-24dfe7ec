## Backlink Automation Agent

Backlink Automation Agent is a deploy-ready Next.js application that creates live backlinks for any target website, pings major search engines for faster indexing, and surfaces a playbook of next actions to keep link velocity high.

### Features

- Generate backlink assets using press, blog, directory, or social tone.
- Automatically publish to multiple paste services (0x0.st, paste.rs, Hastebin) to create live dofollow links.
- Trigger Google and Bing sitemap pings after each automation run.
- Track automation history locally so you can measure cadence day-to-day.
- Surface a curated list of manual submission opportunities to layer on top of the automated links.

### Local Development

```bash
npm install
npm run dev
```

The dev server starts on [http://localhost:3000](http://localhost:3000).

### Production Build

```bash
npm run build
npm run start
```

### Environment

No secrets are required. The agent uses public endpoints to publish backlink payloads and relies on localStorage for client-side run history.
