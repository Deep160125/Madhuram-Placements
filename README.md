# TalentBridge — Placement Consultancy Website Starter

A responsive React + Vite frontend concept for a multi-industry recruitment and placement consultancy. The brand name, contact details, job records and images are placeholders and should be replaced before production.

## Included in this multi-page version

- Responsive premium corporate layout (orange + navy)
- Multi-page React Router architecture (`react-router-dom`) with SPA fallback (`public/_redirects`)
- Pages: Home (`/`), About (`/about`), Services (`/services`), Industries (`/industries`), Job Board (`/jobs`), Job Detail (`/jobs/:id`), Candidate Hub (`/candidates`), Employer Hub (`/employers`), Insights & Salary Guide (`/insights`), Contact (`/contact`), Privacy & Terms (`/privacy`), and 404 fallback
- Dual-audience homepage gateway for job seekers and employers, interactive quick search, and insights preview
- Searchable job listings with industry, location, experience, work mode filters and sorting
- Shareable job detail pages plus quick-view modal and global candidate registration modal
- Employer job-order form that opens WhatsApp with a prefilled message
- Mobile navigation and responsive layouts across desktop, tablet and mobile

## Requirements

- Node.js 20.19+ or 22.12+ recommended
- npm

## Run locally

```bash
npm install
cp .env.example .env
# Edit .env and set VITE_OWNER_WHATSAPP to the owner's number (digits only)
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

## Production build

```bash
npm run build
npm run preview
```

The production website is generated in `dist/`. Deploy that directory to a static hosting provider such as Cloudflare Pages, Netlify, Vercel or an object-storage/CDN setup.

## Important before going live

1. Replace TalentBridge with the final business name and add the actual logo.
2. Replace sample job data in `src/App.jsx` with the open-jobs API. Never present sample vacancies as real jobs.
3. Connect candidate registration to the actual Add Candidate API. The current form only demonstrates the UI and local success state; it does not save data or create leads.
4. Configure `VITE_OWNER_WHATSAPP` in the hosting provider's environment variables. WhatsApp opens a prefilled message; the hirer must press Send. Opening WhatsApp is not proof that the message was sent.
5. Add real company contact details, privacy policy, terms, consent wording and resume retention policy.
6. Add backend-side validation, rate limiting, file type/size checks and secure resume storage when API integration is implemented.
7. Verify all images and replace external Unsplash images with licensed/owned optimised assets if needed.

## Project structure

```text
src/
  components/      Reusable layout, header, footer, modals, forms and UI pieces
  context/         Shared modal state context (candidate & job quick-view modals)
  data/            Centralised jobs, services, industries, insights and FAQ data
  pages/           Dedicated route pages (Home, About, Services, Industries, Jobs, etc.)
  styles/          Extended multi-page styling layered over base design tokens
  App.jsx          Route definitions with React Router
  main.jsx         React entry point
  styles.css       Core responsive styling and design tokens
public/            Static assets and SPA _redirects file
.env.example       Environment variable template
```

## GitHub: first push

Create an empty repository on GitHub, then run these commands from this folder:

```bash
git init
git add .
git commit -m "Build responsive placement consultancy website"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Do not commit `.env` or secrets. Add `.env` to `.gitignore` (Vite templates normally do this; verify before pushing).

## Suggested Git workflow

- `main`: production-ready code.
- `develop`: integration branch for completed features.
- `feature/homepage`, `feature/job-search`, `feature/candidate-form`, etc.: short-lived feature branches.

Example:

```bash
git checkout -b feature/job-search
# make and test changes
git add .
git commit -m "Add job search filters"
git push -u origin feature/job-search
```

Open a pull request into `develop`, review and test it, then merge `develop` into `main` for a production deployment. Enable branch protection and require pull-request review once collaborators are added.

## Hosting and load balancing: what is appropriate here?

This first version is a static React website. It does not need a traditional load balancer to start. A CDN/static host (Cloudflare Pages, Vercel or Netlify) distributes cached assets from edge locations and handles traffic efficiently. That is usually simpler and cheaper than operating multiple web servers behind a load balancer.

When the backend APIs are added, scale the API separately:

1. Put the API behind a managed load balancer or reverse proxy (for example, Azure Application Gateway / Azure Load Balancer, AWS Application Load Balancer, or a managed platform ingress).
2. Run at least two stateless API instances across availability zones/hosts when uptime and traffic justify it.
3. Configure health checks and route only to healthy instances.
4. Store sessions outside individual API instances (or use stateless JWT auth); do not rely on local server memory for shared state.
5. Use a managed database with backups, connection pooling and monitoring. A load balancer does not make a single database highly available by itself.
6. Put uploaded resumes in object storage, not on an individual API server's local disk.
7. Add rate limiting, WAF, TLS, logs, metrics and alerts.

## Learning roadmap

1. React fundamentals: components, props, state, events and controlled forms.
2. Hooks: `useState` for form/filter state and `useMemo` for derived filtered jobs.
3. Responsive CSS: grid, flexbox, media queries and mobile-first design.
4. API integration: HTTP methods, Axios/fetch, loading states, error handling and request validation.
5. Git: commits, branches, pull requests, merge conflicts and tags/releases.
6. Deployment: build output, environment variables, DNS, HTTPS, cache invalidation and rollback.
7. Scaling: CDN vs load balancer, stateless API instances, health checks, database bottlenecks and observability.

## Notes

- This is a frontend prototype, not a production recruitment system.
- The job cards currently use illustrative data.
- Candidate registration is not connected to the Add Candidate API yet.
- Employer WhatsApp submission depends on a valid owner number configured in `.env`.
