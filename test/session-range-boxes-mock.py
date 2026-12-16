"""Exercise the chart-type-agnostic Indie drafts with Python fakes; not an Indie compiler."""
import importlib.machinery
import importlib.util
import inspect
import math
import sys
import types
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

sys.dont_write_bytecode = True

indie = types.ModuleType('indie')
indie.indicator = lambda *a, **kw: lambda cls: cls
indie.param = types.SimpleNamespace(**{name: (lambda *a, **kw: lambda cls: cls) for name in ('bool', 'int', 'str', 'color')})


class Colour:
    def __init__(self, name):
        self.name = name
    def __call__(self, alpha):
        return (self.name, alpha)


BARE = {name: Colour(name) for name in ('AQUA', 'ORANGE', 'PURPLE', 'YELLOW', 'TEAL', 'SILVER', 'TRANSPARENT', 'GREEN', 'RED')}
indie.color = types.SimpleNamespace(**BARE)
indie.plot = types.SimpleNamespace(
    line=lambda *a, **kw: lambda cls: cls,
    fill=lambda *a, **kw: lambda cls: cls,
    candles=lambda *a, **kw: lambda cls: cls,
    Line=lambda value, color=None: {'line': value, 'color': color},
    Fill=lambda **kw: dict(kw, kind='fill'),
    Candles=lambda o, h, l, c, color=None: ('candles', o, h, l, c, color),
)


class Series:
    def __init__(self, default):
        self.default = default
        self.prev = default
        self.now = default
    def __getitem__(self, i):
        return self.now if i == 0 else self.prev
    def __setitem__(self, i, v):
        assert i == 0
        self.now = v
    def advance(self):
        self.prev = self.now
        self.now = self.default


class MainContext:
    created = []
    def new_mut_series_f(self, default=None, size=None):
        series = Series(math.nan if default is None else default)
        MainContext.created.append(series)
        return series


indie.MainContext = MainContext
indie.MutSeriesF = types.SimpleNamespace()


class Factory:
    items = {}
    @classmethod
    def new(cls, init=None, reset=None, size=None):
        line = inspect.currentframe().f_back.f_lineno
        if line not in cls.items:
            series = Series(math.nan)
            series.prev = series.now = math.nan if init is None else init
            if reset is not None:
                series.now = reset
            cls.items[line] = series
        return cls.items[line]


indie.MutSeriesF = Factory
sys.modules['indie'] = indie

schedule = types.ModuleType('indie.schedule')
schedule.ALL_DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
schedule.ScheduleRule = lambda **kw: kw


class Schedule:
    """Minimal Schedule: one rule, optional overnight; membership by timestamp."""
    def __init__(self, rules, except_once=None, except_yearly=None, timezone='UTC'):
        self.rule = rules[0]
        self.zone = ZoneInfo(timezone)
    def key(self, t):
        if t is None or isinstance(t, float) and math.isnan(t):
            return None
        d = datetime.fromtimestamp(t, timezone.utc).astimezone(self.zone)
        start, end, wall = self.rule['start'], self.rule['end'], d.time().replace(tzinfo=None)
        if start < end:
            return d.date().toordinal() if start <= wall < end else None
        if start > end:
            if wall >= start:
                return d.date().toordinal()
            if wall < end:
                return d.date().toordinal() - 1
            return None
        return None
    def __contains__(self, t):
        return self.key(t) is not None
    def is_same_period(self, a, b):
        ka, kb = self.key(a), self.key(b)
        return ka is not None and ka == kb


schedule.Schedule = Schedule
sys.modules['indie.schedule'] = schedule


def load(name, path):
    loader = importlib.machinery.SourceFileLoader(name, path)
    module = importlib.util.module_from_spec(importlib.util.spec_from_loader(loader.name, loader))
    loader.exec_module(module)
    return module


boxes = load('boxes', 'public/ea/Session_Range_Boxes.indie.txt')
ha = load('ha', 'public/ea/Heikin_Ashi_Candles.indie.txt')
NY = ZoneInfo('America/New_York')


def stamp(y, mo, d, h, mi):
    return datetime(y, mo, d, h, mi, tzinfo=NY).astimezone(timezone.utc).timestamp()


DEFAULT_COLORS = (BARE['TEAL'], BARE['AQUA'], BARE['AQUA'],
                  BARE['ORANGE'], BARE['YELLOW'], BARE['ORANGE'],
                  BARE['PURPLE'], BARE['SILVER'], BARE['PURPLE'])


class Bars:
    def __init__(self):
        MainContext.created = []
        Factory.items = {}
        self.main = boxes.Main(20, 0, 2, 0, 3, 0, 7, 0, 8, 0, 12, 0)
        self.main.history = []
        self.bar = 0
    def run(self, ts, hi, lo, shows=(True, True, True), colors=DEFAULT_COLORS, opacity=12):
        for series in MainContext.created:
            if self.bar > 0:
                series.advance()
            else:
                series.prev = series.default
        for series in Factory.items.values():
            series.advance()
        # Indie returns nan for offsets before the first loaded bar.
        self.main.time = [ts, self.main.history[-1] if self.main.history else math.nan]
        self.main.high = [hi, math.nan]
        self.main.low = [lo, math.nan]
        self.main.open = [lo, math.nan]
        self.main.close = [hi, math.nan]
        self.main.bar_index = self.bar
        result = self.main.calc(*shows, *colors, opacity)
        assert len(result) == 12, result
        self.main.history.append(ts)
        self.bar += 1
        return result


def fill_name(cell):
    colour = cell.get('color')
    name = colour.name if isinstance(colour, Colour) else colour[0]
    return name.lower()


def lines(result):
    """Line values of the nine line plots, in decorator order."""
    return tuple(cell['line'] for cell in result[:9])


# New York session 08:00-12:00 NY; London 03:00-07:00; Asian 20:00-02:00.
b = Bars()
r = b.run(stamp(2026, 1, 5, 8, 0), 100, 90)
v = lines(r)
assert v[6:9] == (100, 90, 95), v[6:9]
assert math.isnan(v[0]) and math.isnan(v[3]), 'other sessions stay hidden'
assert fill_name(r[11]) == 'purple' and fill_name(r[9]) == 'transparent'
r = b.run(stamp(2026, 1, 5, 8, 5), 105, 92)
v = lines(r)
assert v[6:9] == (105, 90, 97.5), v[6:9]
r = b.run(stamp(2026, 1, 5, 12, 0), 200, 50)
v = lines(r)
assert math.isnan(v[6]) and math.isnan(v[7]) and math.isnan(v[8]), 'session end is exclusive'
assert fill_name(r[11]) == 'transparent'

# London starts at 03:00 NY local (08:00 UTC in January).
r = b.run(stamp(2026, 1, 6, 3, 0), 60, 55)
v = lines(r)
assert v[3:6] == (60, 55, 57.5) and math.isnan(v[6]), v
r = b.run(stamp(2026, 1, 6, 7, 0), 70, 50)
v = lines(r)
assert math.isnan(v[3]) and math.isnan(v[4])

# Asian session spans midnight New York time: 20:00 -> 02:00 next day.
b = Bars()
r = b.run(stamp(2026, 1, 6, 20, 0), 50, 40)
v = lines(r)
assert v[0:3] == (50, 40, 45), v[0:3]
r = b.run(stamp(2026, 1, 7, 1, 55), 55, 38)
v = lines(r)
assert v[0:3] == (55, 38, 46.5), v[0:3]
r = b.run(stamp(2026, 1, 7, 2, 0), 80, 30)
v = lines(r)
assert math.isnan(v[0]) and math.isnan(v[1]) and math.isnan(v[2])
r = b.run(stamp(2026, 1, 7, 21, 0), 44, 41)
v = lines(r)
assert v[0:3] == (44, 41, 42.5), 'next Asian session resets'

# Hiding a session keeps accumulating it; the range appears when shown again.
b = Bars()
r = b.run(stamp(2026, 1, 5, 8, 0), 100, 90, shows=(True, True, False))
assert math.isnan(lines(r)[6]) and fill_name(r[11]) == 'transparent'
r = b.run(stamp(2026, 1, 5, 8, 5), 104, 96, shows=(True, True, True))
v = lines(r)
assert v[6:9] == (104, 90, 97), v[6:9]

# No out-of-session bar between loaded sessions: first point of the new period
# is hidden to break the line, but it still updates the high and low.
b = Bars()
r = b.run(stamp(2026, 1, 5, 11, 55), 110, 100)
v = lines(r)
assert v[6:9] == (110, 100, 105), v[6:9]
r = b.run(stamp(2026, 1, 6, 8, 0), 120, 90)
v = lines(r)
assert math.isnan(v[6]) and math.isnan(v[7]) and math.isnan(v[8]), 'break point hidden'
assert fill_name(r[11]) == 'transparent'
r = b.run(stamp(2026, 1, 6, 8, 5), 121, 95)
v = lines(r)
assert v[6:9] == (121, 90, 105.5), v[6:9]
assert fill_name(r[11]) == 'purple'

# Heikin Ashi overlay: independent OHLC candles built from chart bars.
Factory.items = {}
ctx = types.SimpleNamespace()
rows = [
    (10.0, 12.0, 9.0, 11.0),
    (11.0, 13.0, 10.5, 12.5),
    (12.5, 12.8, 11.0, 11.2),
]
expected = [
    (10.5, 12.0, 9.0, 10.5),
    (10.5, 13.0, 10.5, 11.75),
    (11.125, 12.8, 11.0, 11.875),
]
UP, DOWN = BARE['GREEN'], BARE['RED']
for index, (o, h, l, c) in enumerate(rows):
    if index > 0:
        for series in Factory.items.values():
            series.advance()
    ctx.open, ctx.high, ctx.low, ctx.close = [o], [h], [l], [c]
    ctx.bar_index = index
    kind, ho, hh, hl, hc, body = ha.Main(ctx, UP, DOWN)
    assert kind == 'candles'
    want = expected[index]
    assert all(math.isclose(got, target, rel_tol=1e-9) for got, target in zip((ho, hh, hl, hc), want)), (index, (ho, hh, hl, hc), want)
    assert body is (UP if hc >= ho else DOWN), 'candle body follows the up/down colors'


# Custom colors: every line takes its color parameter, fills use the shading color and opacity.
# Order: Asian line/mid/fill, London line/mid/fill, New York line/mid/fill.
custom = (BARE['YELLOW'], BARE['RED'], BARE['RED'],
          BARE['GREEN'], BARE['GREEN'], BARE['GREEN'],
          BARE['TEAL'], BARE['ORANGE'], BARE['ORANGE'])
b = Bars()
r = b.run(stamp(2026, 1, 5, 8, 0), 100, 90, colors=custom, opacity=30)
assert r[6]['color'] is BARE['TEAL'] and r[7]['color'] is BARE['TEAL'] and r[8]['color'] is BARE['ORANGE'], 'New York lines use their color parameters'
assert fill_name(r[11]) == 'orange' and r[11]['color'][1] == 0.3, r[11]
assert fill_name(r[9]) == 'transparent'

print('Python mock checks passed for chart-type-agnostic drafts (not an Indie runtime test)')
