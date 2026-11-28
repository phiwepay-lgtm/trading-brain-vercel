"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLibrary, type Study } from "./lib/use-library";

const initial: Study[] = [
  {
    id: "dark",
    name: "Dark Orders",
    description:
      "See beyond the candle. Identify price expansion and put every move in context.",
    category: "Price action",
    platform: "TradingView",
    file: "/ea/Dark_Orders_Pure_Price.pine",
    href: "/ea",
    color: "purple",
    version: "Pine v5",
  },
  {
    id: "trend",
    name: "Trend Predictor",
    description:
      "A volume-weighted anchor for a clearer perspective on market direction.",
    category: "Trend",
    platform: "TradingView",
    file: "/ea/Trend_Predictor.pine",
    href: "/trend-predictor",
    color: "green",
    version: "Pine Script",
  },
  {
    id: "session",
    name: "My Session Range",
    description:
      "Your session, mapped out. Track key highs, lows, and the levels that matter.",
    category: "Sessions",
    platform: "TradingView",
    file: "/ea/Blackwatch_My_Session_Range.pine",
    href: "/session-range",
    color: "blue",
    version: "Pine Script",
  },
  {
    id: "volume",
    name: "NQ Volume Profile",
    description:
      "Discover where volume builds with a developing chart-volume profile.",
    category: "Volume",
    platform: "TradingView",
    file: "/ea/NQ_Developing_Volume_Profile.pine",
    href: "/nq-volume-profile",
    color: "orange",
    version: "Pine Script",
  },
  {
    id: "all",
    name: "All In One",
    description:
      "Four perspectives. One chart. Your essential studies in a single indicator.",
    category: "Multi-tool",
    platform: "TradingView",
    file: "/ea/All_In_One.pine",
    href: "/all-in-one",
    color: "purple",
    version: "Pine Script",
  },
  {
    id: "super",
    name: "Supertrend HA",
    description:
      "A Heikin Ashi research expert advisor, built for the MT5 strategy tester.",
    category: "Trend",
    platform: "MetaTrader 5",
    file: "/ea/Supertrend_HA_Tester_Research.zip",
    href: "/supertrend-tester",
    color: "green",
    version: "Research EA",
  },
];
function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
    chart: (
      <>
        <path d="M4 4v16h17M7 14l4-5 4 3 5-7" />
      </>
    ),
    star: (
      <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z" />
    ),
    folder: <path d="M3 7V5h7l2 3h9v12H3Z" />,
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    arrow: <path d="M7 17 17 7M7 7h10v10" />,
    download: (
      <>
        <path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" />
      </>
    ),
    book: (
      <>
        <path d="M12 5v16M12 5C8 2 4 3 2 4v15c4-2 7-1 10 2 3-3 6-4 10-2V4c-2-1-6-2-10 1Z" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="m9 2 1 3h4l1-3m7 7-3 1v4l3 1M9 22l1-3h4l1 3M2 9l3 1v4l-3 1" />
      </>
    ),
    list: <path d="M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1" />,
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.chart}
    </svg>
  );
}
function Chart({ variant, color }: { variant: number; color: string }) {
  const candles = Array.from({ length: 43 }, (_, i) => {
    const y =
      75 - i * 0.75 + Math.sin(i * 0.56 + variant) * 14 + Math.cos(i * 1.8) * 5;
    return {
      x: 10 + i * 7.6,
      y,
      up: Math.sin(i * 2.3 + variant) > -0.25,
      h: 4 + ((i * 7) % 11),
    };
  });
  return (
    <div className={`chart-preview ${color}`}>
      <svg
        viewBox="0 0 344 116"
        preserveAspectRatio="none"
        aria-label="Illustrative indicator chart"
        role="img"
      >
        <defs>
          <linearGradient id={`fade${variant}`} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".18" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[25, 55, 85].map((y) => (
          <path
            key={y}
            d={`M0 ${y}H344`}
            stroke="#ffffff"
            strokeOpacity=".035"
          />
        ))}
        {variant === 2 && (
          <>
            <rect
              x="70"
              y="25"
              width="93"
              height="70"
              fill="#5b9aff"
              opacity=".07"
            />
            <path
              d="M35 30H310M35 89H310"
              stroke="#548ef5"
              strokeDasharray="4 3"
              opacity=".5"
            />
          </>
        )}
        {variant === 3 &&
          Array.from({ length: 12 }, (_, i) => (
            <rect
              key={i}
              x={270 - ((i * 17) % 62)}
              y={13 + i * 7}
              width={60 + ((i * 17) % 62)}
              height="5"
              fill="currentColor"
              opacity=".2"
            />
          ))}
        <path
          d={`M0 100 ${candles.map((c) => `L${c.x} ${c.y + 15}`).join(" ")} L344 115H0Z`}
          fill={`url(#fade${variant})`}
        />
        {candles.map((c, i) => (
          <g key={i} stroke={c.up ? "#4abda4" : "#b55e79"} opacity=".85">
            <path d={`M${c.x} ${c.y - 5}v${c.h + 10}`} />
            <rect
              x={c.x - 1.8}
              y={c.y}
              width="3.6"
              height={c.h}
              fill={c.up ? "#4abda4" : "#b55e79"}
              stroke="none"
            />
          </g>
        ))}
        {variant !== 2 && (
          <path
            d={`M0 91 ${candles
              .filter((_, i) => i % 3 === 0)
              .map((c) => `L${c.x} ${c.y + 19}`)
              .join(" ")}`}
            stroke="currentColor"
            strokeWidth="1.6"
            fill="none"
          />
        )}
        {variant === 0 && (
          <>
            <path d="m159 71 4 6h-8Z" fill="#bba0ff" />
            <path d="m235 37 4-6h-8Z" fill="#bba0ff" />
          </>
        )}
      </svg>
      <span className="chart-label">
        {variant === 5 ? "MT5" : "NQ · 15m"}
        <i />
        ILLUSTRATIVE PREVIEW
      </span>
    </div>
  );
}
export default function HomePage() {
  const library = useLibrary(initial);
  const { studies, favorites, user, loading, busy, available } = library;
  const [view, setView] = useState("All indicators");
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState("All platforms");
  const [sort, setSort] = useState("Recently added");
  const [list, setList] = useState(false);
  const [modal, setModal] = useState(false);
  const [notice, setNotice] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === "Escape") setModal(false);
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);
  const toggle = (id: string) => void library.toggle(id);
  const filtered = studies
    .filter(
      (s) =>
        (view !== "Favorites" || favorites.includes(s.id)) &&
        (category === "All" || s.category === category) &&
        (platform === "All platforms" || s.platform === platform) &&
        `${s.name} ${s.description}`
          .toLowerCase()
          .includes(search.toLowerCase()),
    )
    .sort((a, b) => (sort === "Name A–Z" ? a.name.localeCompare(b.name) : 0));
  return (
    <div className="workspace">
      <aside className="sidebar">
        <Link href="/" className="logo">
          <span className="logo-mark">
            <Icon name="chart" size={24} />
          </span>
          trading<span className="logo-light">brain</span>
          <span className="logo-dot">.</span>
        </Link>
        <div className="workspace-switch">
          <span className="workspace-avatar">TB</span>
          <div>
            Personal workspace
            <small>{user ? "Cloud account" : "Browser-only library"}</small>
          </div>
          <span className="muted">⌄</span>
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav>
          {[
            ["grid", "All indicators"],
            ["star", "Favorites"],
            ["folder", "Collections"],
          ].map(([icon, title]) => (
            <button
              key={title}
              className={view === title ? "nav-item active" : "nav-item"}
              onClick={() => {
                setView(title);
                setCategory("All");
                setSearch("");
              }}
            >
              <Icon name={icon} />
              {title}
              <span>
                {title === "Favorites"
                  ? favorites.length
                  : title === "All indicators"
                    ? studies.length
                    : "3"}
              </span>
            </button>
          ))}
        </nav>
        <div className="nav-label collection-label">
          YOUR COLLECTIONS{" "}
          <button
            aria-label="View collections"
            onClick={() => setView("Collections")}
          >
            <Icon name="plus" size={14} />
          </button>
        </div>
        {[
          ["purple", "Price action"],
          ["green", "Trend"],
          ["blue", "Sessions"],
        ].map(([color, title]) => (
          <button
            key={title}
            className={`collection-item ${category === title ? "selected" : ""}`}
            onClick={() => {
              setView("All indicators");
              setCategory(title);
            }}
          >
            <i className={color} />
            {title}
          </button>
        ))}
        <div className="sidebar-bottom">
          <div className="small-promo">
            <span className="promo-icon">✧</span>
            <strong>A sharper trading toolkit.</strong>
            <p>
              Less noise. More clarity.
              <br />
              All your edge, in one place.
            </p>
            <button
              onClick={() => {
                setModal(true);
              }}
            >
              Build your library <Icon name="arrow" size={14} />
            </button>
          </div>
          <button
            className="nav-item"
            onClick={() => {
              setNotice(
                "Open any indicator to find source code, installation instructions, and research notes.",
              );
            }}
          >
            <Icon name="book" />
            Help & resources
            <Icon name="arrow" size={14} />
          </button>
          <div className="profile">
            <span className="profile-avatar">P</span>
            <div>
              <Link href="/account">
                {user ? "Manage account" : "Sign in for cloud sync"}
                <small>
                  {user
                    ? "Private cloud library"
                    : "Currently saved on this device"}
                </small>
              </Link>
            </div>
            <span className="online-dot" />
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> <strong>{view}</strong>
          </div>
          <div className="topbar-right">
            <Link href="/account" className="private-label">
              <span className="online-dot" />
              {user ? "Cloud account" : "Sign in / Create account"}
            </Link>
            <span className="top-avatar">P</span>
          </div>
        </header>
        <main className="dashboard">
          <div className="page-title">
            <div className="eyeline">
              <span /> YOUR EDGE, ORGANIZED
            </div>
            <div className="heading-row">
              <div>
                <h1>
                  Your indicator library<span>.</span>
                </h1>
                <p>A home for your tools. A clearer view of the market.</p>
              </div>
              <button
                className="add-button"
                disabled={loading || busy || !available}
                onClick={() => setModal(true)}
              >
                <Icon name="plus" size={17} />
                Add indicator
              </button>
            </div>
          </div>
          <section className="cloud-status" aria-label="Library connection">
            <div>
              <strong>
                {loading
                  ? "Loading your library…"
                  : user
                    ? available
                      ? "Private cloud library"
                      : "Cloud library unavailable"
                    : "Browser-only library"}
              </strong>
              <p>
                {user
                  ? "Account data is separate from this browser’s local library. Cloud writes are confirmed before display."
                  : "Sign in to save indicators across devices. Guest uploads stay in this browser only."}
              </p>
            </div>
            <div className="cloud-status-actions">
              {user && available && (
                <button
                  disabled={busy || loading}
                  onClick={() => void library.importLocal()}
                >
                  {busy ? "Working…" : "Import browser library"}
                </button>
              )}
              {user && !available && !loading && (
                <button onClick={() => void library.retry()}>
                  Retry connection
                </button>
              )}
              <Link href="/account">
                {user ? "Manage account →" : "Connect cloud account →"}
              </Link>
            </div>
          </section>
          {library.error && (
            <p className="library-error" role="alert">
              {library.error}
            </p>
          )}
          {library.message && (
            <p className="library-message" role="status">
              {library.message}
            </p>
          )}
          <section className="overview" aria-label="Library overview">
            <div>
              <span className="stat-icon purple">
                <Icon name="chart" />
              </span>
              <div>
                <span>Total indicators</span>
                <strong>
                  {studies.length.toString().padStart(2, "0")}
                  <small>Your growing toolkit</small>
                </strong>
              </div>
            </div>
            <div>
              <span className="stat-icon amber">
                <Icon name="star" />
              </span>
              <div>
                <span>Favorites</span>
                <strong>
                  {favorites.length.toString().padStart(2, "0")}
                  <small>Always within reach</small>
                </strong>
              </div>
            </div>
            <div>
              <span className="stat-icon blue">
                <Icon name="folder" />
              </span>
              <div>
                <span>Collections</span>
                <strong>
                  03<small>Built around your workflow</small>
                </strong>
              </div>
            </div>
            <div>
              <span className="stat-icon green">
                <Icon name="check" />
              </span>
              <div>
                <span>Your workspace</span>
                <strong className="workspace-status">
                  Ready to explore
                  <small>
                    <i /> Everything in one place
                  </small>
                </strong>
              </div>
            </div>
          </section>
          <section className="library">
            <div className="section-title">
              <h2>
                {view === "All indicators" ? "All indicators" : view}{" "}
                <span>
                  {view === "Favorites" ? favorites.length : studies.length}
                </span>
              </h2>
              <span className="library-caption">
                Built for your next session.
              </span>
            </div>
            {view === "Collections" && (
              <div className="collection-cards">
                {["Price action", "Trend", "Sessions"].map((c) => (
                  <button
                    onClick={() => {
                      setCategory(c);
                      setView("All indicators");
                    }}
                    key={c}
                  >
                    <Icon name="folder" />
                    {c}
                    <span>
                      {studies.filter((s) => s.category === c).length}{" "}
                      indicators →
                    </span>
                  </button>
                ))}
              </div>
            )}
            <div className="toolbar">
              <div className="search-box">
                <Icon name="search" size={17} />
                <input
                  ref={searchRef}
                  aria-label="Search indicators"
                  placeholder="Search your indicators..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <kbd>⌘ K</kbd>
              </div>
              <div className="filter-actions">
                <select
                  aria-label="Filter platform"
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                >
                  <option>All platforms</option>
                  <option>TradingView</option>
                  <option>MetaTrader 5</option>
                  <option>Other</option>
                </select>
                <select
                  aria-label="Sort indicators"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option>Recently added</option>
                  <option>Name A–Z</option>
                </select>
                <div className="view-switch">
                  <button
                    aria-label="Grid view"
                    className={!list ? "chosen" : ""}
                    onClick={() => setList(false)}
                  >
                    <Icon name="grid" size={16} />
                  </button>
                  <button
                    aria-label="List view"
                    className={list ? "chosen" : ""}
                    onClick={() => setList(true)}
                  >
                    <Icon name="list" size={17} />
                  </button>
                </div>
              </div>
            </div>
            <div className="category-tabs">
              {[
                "All",
                "Price action",
                "Trend",
                "Volume",
                "Sessions",
                "Multi-tool",
              ].map((c) => (
                <button
                  key={c}
                  className={category === c ? "current" : ""}
                  onClick={() => setCategory(c)}
                >
                  {c}
                  {c === "All" && <span>{studies.length}</span>}
                </button>
              ))}
            </div>
            <div className={`indicator-grid ${list ? "list-view" : ""}`}>
              {filtered.map((s) => (
                <article className="indicator-card" key={s.id}>
                  <Chart
                    variant={Math.max(
                      0,
                      initial.findIndex((i) => i.id === s.id),
                    )}
                    color={s.color}
                  />
                  <div className="indicator-content">
                    <div className="indicator-meta">
                      <span className={`category-pill ${s.color}`}>
                        {s.category}
                      </span>
                      <button
                        className={`favorite ${favorites.includes(s.id) ? "is-favorite" : ""}`}
                        aria-label={`${favorites.includes(s.id) ? "Unfavorite" : "Favorite"} ${s.name}`}
                        disabled={busy || loading || !available}
                        onClick={() => toggle(s.id)}
                      >
                        <Icon name="star" size={17} />
                      </button>
                    </div>
                    {s.storagePath ? (
                      <button
                        className="indicator-title private-title"
                        disabled={busy || loading}
                        onClick={() => void library.download(s)}
                      >
                        {s.name}
                        <Icon name="download" size={16} />
                      </button>
                    ) : (
                      <Link
                        href={s.href === "#" ? s.file : s.href}
                        download={s.href === "#" ? s.name : undefined}
                        className="indicator-title"
                      >
                        {s.name}
                        <Icon name="arrow" size={16} />
                      </Link>
                    )}
                    <p>{s.description}</p>
                    <div className="indicator-footer">
                      <span className="platform-icon">
                        {s.platform === "TradingView" ? "☁" : "▥"}
                      </span>
                      <span>{s.platform}</span>
                      <span className="file-version">{s.version}</span>
                      {s.storagePath ? (
                        <button
                          className="private-download"
                          disabled={busy || loading}
                          aria-label={`Download ${s.name}`}
                          onClick={() => void library.download(s)}
                        >
                          <Icon name="download" size={16} />
                        </button>
                      ) : (
                        <a
                          href={s.file}
                          download
                          aria-label={`Download ${s.name}`}
                        >
                          <Icon name="download" size={16} />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
            {filtered.length === 0 && (
              <div className="empty-state">
                <Icon name="search" size={28} />
                <h3>No indicators found</h3>
                <p>
                  Try another search or add a new indicator to your library.
                </p>
                <button
                  onClick={() => {
                    setSearch("");
                    setCategory("All");
                    setPlatform("All platforms");
                  }}
                >
                  Clear filters
                </button>
              </div>
            )}
            <div className="library-bottom">
              <span>
                Showing {filtered.length} of {studies.length} indicators
              </span>
              <span>
                <span className="online-dot" /> Your library. Your edge.
              </span>
            </div>
          </section>
          <div className="research-note">
            <span>✧</span>
            <div>
              <strong>Good tools support good decisions.</strong>
              <p>
                Indicators are for research and context. Always trade with your
                own plan and risk management.
              </p>
            </div>
            <span className="note-tag">STAY CURIOUS. TRADE MINDFULLY.</span>
          </div>
          <footer className="dashboard-footer">
            <span>© {new Date().getFullYear()} Trading Brain</span>
            <span>
              <Link href="/two-in-one">Dark Orders + Anchor ↗</Link>
              <i /> Not financial advice.
            </span>
          </footer>
        </main>
      </div>
      {notice && (
        <div className="toast" role="status">
          {notice}
          <button aria-label="Dismiss" onClick={() => setNotice("")}>
            <Icon name="close" />
          </button>
        </div>
      )}
      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(false)}>
          <section
            className="add-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              aria-label="Close dialog"
              onClick={() => setModal(false)}
            >
              <Icon name="close" />
            </button>
            <span className="stat-icon purple">
              <Icon name="plus" />
            </span>
            <h2 id="modal-title">Add to your toolkit.</h2>
            <p>
              {user
                ? "Save a source file to your private cloud library. Only your account can access it."
                : "Save a source file in this browser only, or sign in first for private cloud storage."}
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                if (await library.add(data)) setModal(false);
              }}
            >
              <label>
                Indicator name
                <input
                  name="name"
                  placeholder="e.g. My momentum indicator"
                  required
                  maxLength={70}
                  autoFocus
                />
              </label>
              <label>
                Description
                <textarea
                  name="description"
                  placeholder="What makes this tool useful?"
                  maxLength={180}
                />
              </label>
              <div className="form-row">
                <label>
                  Category
                  <select name="category">
                    {[
                      "Price action",
                      "Trend",
                      "Volume",
                      "Sessions",
                      "Multi-tool",
                    ].map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Platform
                  <select name="platform">
                    <option>TradingView</option>
                    <option>MetaTrader 5</option>
                    <option>Other</option>
                  </select>
                </label>
              </div>
              <label className="upload-label">
                <Icon name="download" />
                Indicator source file
                <input
                  name="file"
                  type="file"
                  accept=".pine,.txt,.mq5,.mq4,.js,.py"
                  required
                />
                <small>
                  Text source files only · Up to 2 MB ·{" "}
                  {user ? "Private cloud storage" : "This device only"}
                </small>
              </label>
              <button
                className="add-button"
                type="submit"
                disabled={busy || loading || !available}
              >
                <Icon name="plus" size={17} />
                {busy ? "Saving…" : "Save indicator"}
              </button>
              {library.error && (
                <p className="library-error" role="alert">
                  {library.error}
                </p>
              )}
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
