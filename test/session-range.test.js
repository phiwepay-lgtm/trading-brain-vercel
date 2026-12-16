const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const pine = readFileSync('public/ea/Blackwatch_My_Session_Range.pine', 'utf8');
const indie = readFileSync('public/ea/Blackwatch_My_Session_Range.indie.txt', 'utf8');

test('Pine session range uses an explicit timezone and developing step plots', () => {
  assert.match(pine, /^\/\/@version=6\n/);
  for (const text of ['RobMinty', "input.session('0300-0700'", "input.string('UTC-5'", 'America/New_York', 'endOfDay <= startOfDay', "sessionHours + ':1234567'", 'startTime != trackedStart', 'sessionHigh := math.max(sessionHigh, high)', 'sessionLow := math.min(sessionLow, low)', 'newSession and inSession[1]', 'plot.style_stepline', 'fillgaps=false']) assert.ok(pine.includes(text), `Missing ${text}`);
  assert.equal((pine.match(/^indicator\(/gm) || []).length, 1);
  assert.doesNotMatch(pine, /box\.new/);
});

test('Indie session range uses line plots so the fill is allowed, without a rectangle', () => {
  assert.match(indie, /^# indie:lang_version = 5\n/);
  for (const text of ['RobMinty', "default='Etc/GMT+5'", 'days=ALL_DAYS', 'self.time[0] in self._session', 'self._session.is_same_period(last_seen[1], self.time[0])', 'range_high[0] = max(range_high[1], self.high[0])', 'range_low[0] = min(range_low[1], self.low[0])', "@plot.line('session_high'", "@plot.line('session_low'", "@plot.fill('session_high', 'session_low'", 'break_plot = last_seen[1] == self.time[1]', 'plot.Fill(color=fill_color)', "@param.color('line_color', default=color.TEAL, title='Range line color')", "@param.color('shade_color', default=color.AQUA, title='Range shading color')", "@param.int('shade_opacity', default=10, min=0, max=100, title='Shading opacity (0-100)')", 'def calc(self, show_session, show_fill, line_color, shade_color, shade_opacity):', 'plot.Line(upper, color=line_color)', 'plot.Line(lower, color=line_color)', 'shade_color(shade_opacity / 100.0)']) assert.ok(indie.includes(text), `Missing ${text}`);
  assert.doesNotMatch(indie, /Rectangle|plot\.candles/);
  // The editor rejected a fill on steps: "Fill can be combined only with lines".
  assert.doesNotMatch(indie, /@plot\.steps|plot\.Steps/);
});

test('Indie running range behavior is checked with a Python mock', () => {
  const { execFileSync } = require('node:child_process');
  assert.match(execFileSync('python3', ['test/session-range-mock.py'], { encoding: 'utf8' }), /mock checks passed/);
});

test('chart-type-agnostic Session Range Boxes keeps the 15 inputs, 9 lines and 3 fills', () => {
  const boxes = readFileSync('public/ea/Session_Range_Boxes.indie.txt', 'utf8');
  assert.match(boxes, /^# indie:lang_version = 5\n/);
  for (const text of [
    '@indicator(\'Session Range Boxes\', overlay_main_pane=True)', "TIMEZONE = 'America/New_York'",
    'make_schedule(', 'Schedule(rules=[rule], timezone=TIMEZONE)', 'update_session_range(',
    'self.new_mut_series_f(nan)', 'self.time[0] in schedule',
    'schedule.is_same_period(last_seen[1], self.time[0])', 'not isnan(self.time[1])',
    'last_seen[1] == self.time[1]', 'range_high[0] = max(range_high[1], self.high[0])',
    'range_low[0] = min(range_low[1], self.low[0])', 'middle = (range_high[0] + range_low[0]) / 2.0',
    "plot.Fill(color=asian_fill)", "plot.Fill(color=london_fill)", "plot.Fill(color=new_york_fill)",
    'self.high[0]', 'self.low[0]',
    "@param.color('a_line_color', default=color.TEAL, title='Asian high/low color')",
    "@param.color('a_mid_color', default=color.AQUA, title='Asian midpoint color')",
    "@param.color('a_fill_color', default=color.AQUA, title='Asian shading color')",
    "@param.color('l_line_color', default=color.ORANGE, title='London high/low color')",
    "@param.color('l_mid_color', default=color.YELLOW, title='London midpoint color')",
    "@param.color('l_fill_color', default=color.ORANGE, title='London shading color')",
    "@param.color('n_line_color', default=color.PURPLE, title='New York high/low color')",
    "@param.color('n_mid_color', default=color.SILVER, title='New York midpoint color')",
    "@param.color('n_fill_color', default=color.PURPLE, title='New York shading color')",
    "@param.int('shade_opacity', default=12, min=0, max=100, title='Shading opacity (0-100)')",
    'plot.Line(asian_high, color=a_line_color)', 'plot.Line(asian_low, color=a_line_color)',
    'plot.Line(asian_mid, color=a_mid_color)', 'plot.Line(london_high, color=l_line_color)',
    'plot.Line(london_mid, color=l_mid_color)', 'plot.Line(new_york_high, color=n_line_color)',
    'plot.Line(new_york_mid, color=n_mid_color)', 'alpha = shade_opacity / 100.0',
    'asian_fill = a_fill_color(alpha) if not isnan(asian_high) else color.TRANSPARENT',
    'new_york_fill = n_fill_color(alpha) if not isnan(new_york_high) else color.TRANSPARENT',
  ]) assert.ok(boxes.includes(text), `Missing ${text}`);
  assert.equal((boxes.match(/^@param\.(bool|int)\(/gm) || []).length, 16);
  assert.equal((boxes.match(/^@param\.color\(/gm) || []).length, 9);
  assert.equal((boxes.match(/^@param\./gm) || []).length, 25);
  assert.equal((boxes.match(/^@plot\.line\(/gm) || []).length, 9);
  assert.equal((boxes.match(/^@plot\.fill\(/gm) || []).length, 3);
  for (const plot of ['asian_high', 'asian_low', 'asian_mid', 'london_high', 'london_low', 'london_mid', 'new_york_high', 'new_york_low', 'new_york_mid']) {
    assert.ok(boxes.includes(`@plot.line('${plot}'`), `Missing plot ${plot}`);
  }
  for (const text of ['show_asian', 'a_start_hour', 'a_start_min', 'a_end_hour', 'a_end_min', 'show_london', 'l_start_hour', 'l_start_min', 'l_end_hour', 'l_end_min', 'show_new_york', 'n_start_hour', 'n_start_min', 'n_end_hour', 'n_end_min']) {
    assert.ok(boxes.split('\n').some(line => line.startsWith("@param.") && (line.startsWith(`@param.bool('${text}'`) || line.startsWith(`@param.int('${text}'`))), `Missing param ${text}`);
  }
  // Chart-type agnostic: only chart bars and line/fill plots, no drawings or candles plots.
  assert.doesNotMatch(boxes, /Rectangle|@plot\.candles|plot\.candles|@plot\.bar_color|self\.volume/);
  assert.doesNotMatch(boxes, /chart\.draw|color\.hex\('#\w{3}'\)/);
});

test('Heikin Ashi overlay is a separate Indie 5.19+ candles plot', () => {
  const overlay = readFileSync('public/ea/Heikin_Ashi_Candles.indie.txt', 'utf8');
  assert.match(overlay, /^# indie:lang_version = 5\n/);
  for (const text of [
    "5.19", "@indicator('Heikin Ashi Candles', overlay_main_pane=True)",
    "@plot.candles(title='Heikin Ashi', up_color=color.GREEN, down_color=color.RED)",
    '(self.open[0] + self.high[0] + self.low[0] + self.close[0]) / 4.0',
    'if self.bar_index == 0:', 'ha_open[0] = (self.open[0] + self.close[0]) / 2.0',
    'ha_open[0] = (ha_open[1] + ha_close[1]) / 2.0',
    'ha_high = max(self.high[0], ha_open[0], ha_close[0])',
    'ha_low = min(self.low[0], ha_open[0], ha_close[0])',
    "@param.color('up_color', default=color.GREEN, title='Up candle color')",
    "@param.color('down_color', default=color.RED, title='Down candle color')",
    'def Main(self, up_color, down_color):',
    'body_color = up_color if ha_close[0] >= ha_open[0] else down_color',
    'return plot.Candles(ha_open[0], ha_high, ha_low, ha_close[0], color=body_color)',
  ]) assert.ok(overlay.includes(text), `Missing ${text}`);
  assert.equal((overlay.match(/^@plot\./gm) || []).length, 1);
  assert.doesNotMatch(overlay, /color\.TEAL|self\.volume/);
});

test('session range page lists the chart-type agnostic drafts alongside the original pair', () => {
  const page = readFileSync('app/session-range/sources.tsx', 'utf8');
  for (const text of [
    "boxes: { title: 'Indie three-session boxes', path: '/ea/Session_Range_Boxes.indie.txt', first: '# indie:lang_version = 5', filename: 'Session_Range_Boxes.indie.txt' }",
    "overlay: { title: 'Indie Heikin Ashi overlay', path: '/ea/Heikin_Ashi_Candles.indie.txt', first: '# indie:lang_version = 5', filename: 'Heikin_Ashi_Candles.indie.txt' }",
    '<Source kind="boxes" /><Source kind="overlay" />', 'Chart-type agnostic Indie alternative',
  ]) assert.ok(page.includes(text), `Missing ${text}`);
  assert.ok(page.includes("`Show ${file.title} code`"));
});

test('chart-type-agnostic drafts parse as Python syntax and pass the mock harness', () => {
  const { execFileSync } = require('node:child_process');
  for (const file of ['public/ea/Session_Range_Boxes.indie.txt', 'public/ea/Heikin_Ashi_Candles.indie.txt']) {
    execFileSync('python3', ['-c', 'import ast, sys; ast.parse(open(sys.argv[1]).read())', file]);
  }
  assert.match(execFileSync('python3', ['test/session-range-boxes-mock.py'], { encoding: 'utf8' }), /mock checks passed/);
});
