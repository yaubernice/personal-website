/** Portfolio content for the studio drawers. Edit here — not the HTML. */

export const filters = [
  { id: "all", label: "All" },
  { id: "quant", label: "Quant & Finance" },
  { id: "fullstack", label: "Full-Stack & Cloud" },
  { id: "ai", label: "Applied AI" },
];

export const projects = [
  {
    id: "portfolytix",
    title: "Portfolytix",
    subtitle: "Ledger-derived holdings and time-weighted returns",
    badge: "Individual",
    badgeTone: "quiet",
    categories: ["quant", "fullstack"],
    icon: "bars",
    demo: "",
    github: "https://github.com/yaubernice",
    stack: {
      Core: ["Python", "FastAPI", "Pydantic"],
      Frontend: ["Next.js", "dashboard charts"],
      "Backend / Data": ["PostgreSQL", "Redis", "SQLAlchemy", "Alembic"],
    },
    metrics: [
      { label: "Source of truth", value: "Ledger" },
      { label: "Return math", value: "TWR" },
      { label: "Bar ingest", value: "Idempotent" },
    ],
    media: {
      default: "shots",
      shots: [
        { src: "assets/projects/portfolytix-dashboard.png", alt: "Portfolytix dashboard overview." },
        { src: "assets/projects/portfolytix-portfolio.png", alt: "Portfolytix portfolio holdings view." },
      ],
      chart: {
        kind: "allocation",
        title: "Sample allocation preview",
        caption: "Ledger-derived weights · cash-flow adjusted",
        stats: "TWR tracked · holdings from transactions only",
        slices: [
          { label: "Equities", pct: 42 },
          { label: "ETFs", pct: 28 },
          { label: "Cash", pct: 18 },
          { label: "Crypto", pct: 12 },
        ],
      },
      video: "",
    },
    built: [
      "Holdings derived from the transaction ledger — not stored as a second balance.",
      "Time-weighted returns so deposits and withdrawals are removed from performance.",
      "REST surface for dashboard, positions, watchlist, and screening.",
    ],
    pipeline: [
      { title: "Transactions", detail: "Buys, sells, deposits, and withdrawals land in the ledger." },
      { title: "Derive holdings", detail: "Positions computed from ledger events — never double-booked." },
      { title: "Ingest bars", detail: "Scheduled fetch → validate → upsert on symbol + timestamp." },
      { title: "Serve API", detail: "Dashboard, positions, watchlist, and screening endpoints." },
    ],
    tradeoffs: [
      "Idempotent upserts on (symbol, timestamp) so re-runs never duplicate bars.",
      "TWR instead of simple returns so cash flows do not inflate performance.",
      "Run ledger records OK / FAILED so a failed ingest does not silently skip a day.",
    ],
    impact: [
      "Single source of truth for holdings from the ledger.",
      "Safe re-ingest for market data without duplicate bars.",
      "Dashboard-ready portfolio and screening endpoints.",
    ],
  },
  {
    id: "sinovation",
    title: "Sinovation Living Lab",
    subtitle: "NLP routing for routine tenant enquiries",
    badge: "1st Runner-up",
    badgeTone: "award",
    categories: ["ai", "fullstack"],
    icon: "chat",
    demo: "",
    github: "https://github.com/yaubernice",
    stack: {
      Core: ["Python", "NLP", "intent classification"],
      Frontend: ["React", "Vite", "Tailwind", "Recharts"],
      "Backend / Data": ["Property APIs", "ops consolidation"],
    },
    metrics: [
      { label: "Routine auto", value: "~80%" },
      { label: "Award", value: "1st RU" },
      { label: "Horizon", value: "Multi-site" },
    ],
    media: {
      default: "shots",
      shots: [
        { src: "assets/projects/sinovation-executive.png", alt: "Sinovation executive dashboard." },
        { src: "assets/projects/sinovation-operations.png", alt: "Sinovation operations console." },
        { src: "assets/projects/sinovation-chat.png", alt: "Sinovation chat interface." },
        { src: "assets/projects/sinovation-dashboard.png", alt: "Sinovation analytics dashboard." },
      ],
      chart: null,
      video: "",
    },
    built: [
      "NLP classifier that splits enquiries into routine vs needs-a-human.",
      "Routine path answered from property-management APIs; everything else queued for staff.",
      "Staff React console for complaint volume, resolution time, and weekly trends.",
    ],
    pipeline: [
      { title: "Enquiry in", detail: "Tenant message lands in the intake queue." },
      { title: "Classify", detail: "Intent model scores routine vs escalate." },
      { title: "Route", detail: "High-confidence routine → APIs; low confidence → staff." },
      { title: "Ops view", detail: "Volume, risk, and category mix in one React console." },
    ],
    tradeoffs: [
      "Confidence threshold on intent: fewer false auto-replies, more handoffs at the margin.",
      "Bot stays on the high-coverage routine slice instead of forcing every intent through NLP.",
      "Multi-property rollout reuses enquiry flow rather than forking per building.",
    ],
    impact: [
      "~80% of routine tenant enquiries handled on the bot path.",
      "1st runner-up · Sinovation Living Lab (Oct 2025 – June 2026).",
      "Ops dashboard that surfaces volume, risk, and category mix.",
    ],
  },
  {
    id: "surge",
    title: "HK Surge Pricing Platform",
    subtitle: "Event-time surge scores on Kafka + Spark",
    badge: "Course",
    badgeTone: "quiet",
    categories: ["fullstack", "quant"],
    icon: "nodes",
    demo: "",
    github: "https://github.com/yaubernice",
    stack: {
      Core: ["Python", "Kafka", "Spark Structured Streaming"],
      Frontend: ["Streamlit"],
      "Backend / Data": ["Spark DataFrames", "Bellman-Ford", "NetworkX"],
    },
    metrics: [
      { label: "Road nodes", value: "96k" },
      { label: "Edges", value: "176k" },
      { label: "Surge clock", value: "Event-time" },
    ],
    media: {
      default: "shots",
      shots: [
        { src: "assets/projects/surge-map.png", alt: "Hong Kong ride-hailing map with routed path." },
        { src: "assets/projects/surge-dashboard.png", alt: "Surge pricing dashboard." },
      ],
      chart: null,
      video: "",
    },
    built: [
      "Ride and driver events produced to Kafka, consumed by Spark Structured Streaming.",
      "Per-district surge on event time as a windowed rides-vs-drivers aggregate.",
      "Streamlit view for path, district surge, and ETA.",
    ],
    pipeline: [
      { title: "Produce", detail: "Ride / driver events → Kafka topics." },
      { title: "Stream", detail: "Spark windows on event time with watermarks." },
      { title: "Surge", detail: "District rides-vs-drivers aggregate → surge score." },
      { title: "Route", detail: "Bellman-Ford on ~96k / 176k graph; Dijkstra baseline." },
    ],
    tradeoffs: [
      "Event-time windows over processing-time totals so late events stay honest.",
      "Watermarks + checkpointing for restart-safe offsets instead of fragile in-memory state.",
      "Distributed Bellman-Ford for the full graph; NetworkX Dijkstra kept as a distance check.",
    ],
    impact: [
      "Event-time surge instead of a single running total.",
      "Restart-safe streaming with committed offsets.",
      "Comparable routes across distributed and single-node solvers.",
    ],
  },
  {
    id: "similarity",
    title: "Image Similarity",
    subtitle: "Visual search across VGG19, DINOv2, and CLIP",
    badge: "Studio",
    badgeTone: "quiet",
    categories: ["ai"],
    icon: "image",
    demo: "",
    github: "https://github.com/yaubernice",
    stack: {
      Core: ["Python", "FastAPI", "OpenCV"],
      Frontend: ["Similarity studio UI"],
      "Backend / Data": ["FAISS", "VGG19", "DINOv2", "CLIP", "TensorFlow", "PyTorch"],
    },
    metrics: [
      { label: "Indexes", value: "4 models" },
      { label: "Search", value: "FAISS IP" },
      { label: "Eval", value: "P@k · mAP" },
    ],
    media: {
      default: "shots",
      shots: [
        { src: "assets/projects/similarity-search.png", alt: "Similarity studio nearest neighbours." },
        { src: "assets/projects/similarity-evaluation.png", alt: "Similarity evaluation metrics." },
        { src: "assets/projects/similarity-compare.jpg", alt: "Model comparison on one photograph." },
        { src: "assets/projects/similarity-studio.png", alt: "Similarity studio interface." },
      ],
      chart: null,
      video: "",
    },
    built: [
      "Query embeddings with GeM VGG19, DINOv2, CLIP, or a triplet-tuned DINOv2.",
      "Per-model FAISS IndexFlatIP on unit vectors.",
      "Optional flip averaging, PCA whitening, and ORB/RANSAC re-rank.",
    ],
    pipeline: [
      { title: "Embed", detail: "Query image → chosen backbone (VGG19 / DINOv2 / CLIP)." },
      { title: "Optional polish", detail: "Flip average, PCA whitening (fit on DB only)." },
      { title: "Retrieve", detail: "FAISS IndexFlatIP nearest neighbours." },
      { title: "Re-rank", detail: "Optional ORB/RANSAC geometric consistency." },
    ],
    tradeoffs: [
      "Whitening fit on the database only — never on the query set — to block leakage.",
      "Kept original VGG19 GAP index as a baseline beside stronger embeddings.",
      "Re-rank is optional: better geometry when needed, skipped for latency-sensitive runs.",
    ],
    impact: [
      "Side-by-side retrieval across embedding families.",
      "Re-rank path for geometric consistency when needed.",
      "Repeatable eval harness on a fixed Caltech-101 slice.",
    ],
  },
];

export const resume = {
  name: "Yau, Cheuk Nam Bernice",
  headline: "Computer Science & Quantitative Finance Dual-Degree Student · HKUST",
  location: "Hong Kong",
  email: "yaubernice@gmail.com",
  phone: "",
  linkedin: "https://www.linkedin.com/in/bernice-yau-033475307",
  github: "https://github.com/yaubernice",
  pdf: "assets/Resume_Yau_Cheuk_Nam_Bernice.pdf",
  education: {
    school: "HKUST",
    program: "Dual Degree in Technology and Management",
    detail: "BBA Finance + BEng Computer Science",
    dates: "Sept 2024 – June 2029",
    notes: [
      "Systems & ML: operating systems, deep learning, computer vision",
      "Quant: capital asset pricing, portfolio allocation, financial modeling",
    ],
  },
  stack: {
    "Programming & Data": ["Python", "SQL", "C++", "PostgreSQL", "MongoDB"],
    "Quant & Backtesting": ["Pandas", "NumPy", "Walk-forward tests", "ATR sizing"],
    "Applied AI": ["FastAPI", "NLP pipelines", "LLM workflows", "Computer vision"],
    "Backend & Cloud": ["Kafka", "Spark", "Docker", "Linux", "AWS", "Git"],
  },
  achievements: [
    "HKUST Dean’s List",
    "GDG Hackathon 2026 Champion",
    "Roostoo Quant Hackathon · Shortlisted",
    "Sinovation Living Lab · 1st Runner-up",
    "Tongcheng Travel Scholarship 2024–2025",
    "Champion · Social Enterprise Challenge 2022–2023",
  ],
  languages: [
    { name: "English", level: "fluent" },
    { name: "Cantonese", level: "native" },
    { name: "Mandarin", level: "fluent" },
  ],
  experience: [
    {
      role: "Investment intern",
      org: "Office of Knowledge Transfer, HKUST",
      dates: "Feb 2026 – Aug 2026",
      bullets: [
        "Technical due diligence on AI / deep-tech start-ups",
        "LLM-assisted investment memos and research notes",
        "UAT for a Salesforce E-fund platform",
      ],
    },
    {
      role: "IT intern",
      org: "Continuing Education Fund, WFSFAA",
      dates: "Jul 2025 – Aug 2025",
      bullets: [
        "Computer vision for document matching and fraud checks",
        "Python scraping with OCR and NLP pipelines",
        "Same CV / NLP stack resurfaces in Sinovation and image similarity",
      ],
    },
  ],
  featured: [
    {
      id: "portfolytix",
      title: "Portfolytix",
      blurb: "Ledger-derived holdings, idempotent bar ingest, time-weighted returns.",
    },
    {
      id: "sinovation",
      title: "Sinovation Living Lab",
      blurb: "NLP routing for routine tenant enquiries · ~80% automation on the bot path.",
    },
    {
      id: "surge",
      title: "HK Surge Pricing Platform",
      blurb: "Event-time surge on Kafka + Spark · ~96k nodes / 176k edges.",
    },
    {
      id: "similarity",
      title: "Image Similarity",
      blurb: "Visual search across VGG19, DINOv2, and CLIP with FAISS + eval harness.",
    },
  ],
};
