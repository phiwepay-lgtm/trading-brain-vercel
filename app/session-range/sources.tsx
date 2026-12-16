'use client';

import Link from 'next/link';
import { useState } from 'react';

const files = {
  pine: { title: 'TradingView Pine', path: '/ea/Blackwatch_My_Session_Range.pine', first: '//@version=6', filename: 'Blackwatch_My_Session_Range.pine' },
  indie: { title: 'Indie draft', path: '/ea/Blackwatch_My_Session_Range.indie.txt', first: '# indie:lang_version = 5', filename: 'Blackwatch_My_Session_Range.indie.txt' },
  boxes: { title: 'Indie three-session boxes', path: '/ea/Session_Range_Boxes.indie.txt', first: '# indie:lang_version = 5', filename: 'Session_Range_Boxes.indie.txt' },
  overlay: { title: 'Indie Heikin Ashi overlay', path: '/ea/Heikin_Ashi_Candles.indie.txt', first: '# indie:lang_version = 5', filename: 'Heikin_Ashi_Candles.indie.txt' },
};
type FileKey = keyof typeof files;

function Source({ kind }: { kind: FileKey }) {
  const file = files[kind];
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  async function show() {
    setLoading(true); setCode(''); setMessage('');
    try {
      const response = await fetch(file.path, { cache: 'no-store' });
      if (!response.ok) throw new Error('Unable to load the file; use the download link instead.');
      const text = await response.text();
      if (!text.startsWith(file.first + '\n')) throw new Error('Unexpected source file. Nothing was copied.');
      setCode(text); setMessage('Loaded. Select all existing editor text before pasting.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to load the file.'); }
    finally { setLoading(false); }
  }
  async function copy() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(code); setMessage('Copied. Replace the editor contents before pasting.');
    } catch { setMessage('Clipboard access blocked. Select and copy the code below manually.'); }
  }
  return <div className="details"><h3>{file.title}</h3><div className="download"><div><strong>{file.filename}</strong></div><a className="button primary" href={file.path} download>Download {file.title}</a></div>
    <div className="actions"><button className="button secondary" type="button" disabled={loading} onClick={() => void show()}>{loading ? 'Loading…' : `Show ${file.title} code`}</button>
      {code && <div className="code-panel"><p>Replace all text in your editor with this one script.</p><textarea aria-label={`${file.title} code`} value={code} readOnly spellCheck={false} onFocus={event => event.currentTarget.select()} /><button className="button secondary" type="button" onClick={() => void copy()}>Copy {file.title} code</button></div>}
      <p className="status" role="status">{message}</p></div>
  </div>;
}

export default function SessionRange() {
  return <main className="page"><header><Link className="brand" href="/">TRADING BRAIN <span>/</span> DARK ORDERS</Link><span className="tag">SESSION RANGE</span></header>
    <section className="intro"><p className="eyebrow">YOUR TRADING HOURS / RANGE</p><h1>My Session Range<span>.</span></h1><p>Separate TradingView and Indie session-range drafts.</p></section>
    <section className="card"><div className="card-heading"><div><p className="eyebrow">TRADINGVIEW / INDIE</p><h2>Choose your platform</h2><p>Based on Blackwatch Advisory’s modification of RobMinty’s FXN - Asian Session Range.</p></div></div>
      <div className="details"><h3>Session times and timezone</h3><p>The default is 03:00–07:00 fixed EST (UTC−5). The original source used a hard-coded broker offset; these drafts use an explicit timezone, so times may differ from the original. For US Eastern time that follows daylight saving, enter America/New_York. The Indie default is Etc/GMT+5, the IANA name for fixed UTC−5.</p></div>
      <div className="details"><h3>How the range is shown</h3><p>The Pine draft plots developing high and low steps and the Indie draft plots developing high and low lines, each with optional shading, for every session in loaded history. Both allow the range color, shading color and shading opacity to be adjusted in the indicator Settings; the Indie draft exposes them as Range line color, Range shading color and Shading opacity (0-100). The edges expand as new extremes occur; they do not trace individual candle highs and lows. Both include bars by open time and change during the session. Use intraday bars aligned to the boundaries; missing data or straddling bars can affect the range.</p></div>
      <Source kind="pine" /><Source kind="indie" />
      <div className="details"><h3>Chart-type agnostic Indie alternative</h3><p>Session Range Boxes is a separate Indie script with 25 inputs: show switches and start/end hour and minute for the Asian (default 20:00–02:00, overnight), London (03:00–07:00) and New York (08:00–12:00) sessions in America/New_York, plus color pickers for each session’s high/low lines, midpoint line and shading and a shared Shading opacity (0-100). It plots each session’s developing high, low and midpoint as lines with optional shading. It reads only the chart’s time and open/high/low/close and returns line and fill plots, so it does not depend on a drawing, candle or rectangle API and can run on any chart type where custom indicators are allowed. On Renko the platform hides indicators. If the editor rejects a native Heikin Ashi chart type, use a standard Candles chart; the separate Heikin Ashi overlay redraws Heikin Ashi candles with the Indie 5.19+ candles plot on top of the chart candles and has Up candle color and Down candle color inputs; the chart candles, real prices, orders and stops are not changed. Bars count by open time, sessions may overlap, and hiding a session only hides its outputs. Neither script has been compiled in the user’s Indie editor.</p></div>
      <Source kind="boxes" /><Source kind="overlay" />
      <aside><strong>Verification and differences.</strong> Neither script has been compiled in its target editor. The Indie version is a draft and requires schedule, line and fill APIs. Indie fills can only join line plots, so its high and low are @plot.line; the editor rejected a fill on steps with “Fill can be combined only with lines”. Lines and shading stop with session bars; if sessions have no intervening bars, the first point is hidden to avoid joining them, but the bar still counts toward the high and low. Pine is limited to intraday timeframes up to one hour. On a TradingView Heikin Ashi chart the Pine script uses synthetic candle highs and lows; those are not executable prices. The user’s Indie editor reports “The selected chart type is not supported” when the indicator is added to the Heikin Ashi chart type; use a standard Candles chart. The Indie script uses the chart’s high and low, not synthetic Heikin Ashi prices. The color inputs were added after the editor errors above and have not been compiled in the user’s Indie editor. Compare session times and ranges before use.</aside>
    </section><footer>TRADING BRAIN / SESSION RANGE <span>NOT FINANCIAL ADVICE</span></footer></main>;
}
