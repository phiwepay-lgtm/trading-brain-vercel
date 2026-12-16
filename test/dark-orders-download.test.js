const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');

const source = readFileSync('public/ea/Dark_Orders_Pure_Price.pine', 'utf8');
test('Dark Orders Pure Price uses the supplied price and Heikin Ashi filters without volume', () => {
  assert.match(source, /^\/\/@version=5\r?\nindicator\("Dark Orders Pure Price \+ History \[Blackwatch\]".*overlay=true/m);
  for (const fragment of [
    'input.int(50, "Prevailing Lookback', 'input.float(1.8, "Range Expansion',
    'input.float(1.8, "Body Expansion', 'barRange = high - low', 'body = math.abs(close - open)',
    'ta.sma(barRange, len)', 'ta.sma(body, len)', 'ta.stdev(barRange, len)', 'ta.stdev(body, len)',
    'rangeRvol = prevRange > 0 ? barRange / prevRange : 1.0',
    'bodyRvol = prevBody > 0 ? body / prevBody : 1.0',
    'isRangeUnusual = rangeRvol >= rangeMult and rangeZ >= 1.5',
    'isBodyUnusual = bodyRvol >= bodyMult and bodyZ >= 1.5',
    'request.security(haT, timeframe.period, [open, close])',
    'haExpanding = haBody > haBodyAvg * 1.2',
    'isUnusual = isRangeUnusual and isBodyUnusual',
    'darkBull = isUnusual and haExpanding and close > open',
    'darkBear = isUnusual and haExpanding and close < open',
    'bullCol = color.new(#00E5FF, 10)', 'bearCol = color.new(#FF3D57, 10)',
    'warnCol = color.new(color.orange, 30)',
    'barcolor(darkBull ? bullCol : darkBear ? bearCol : isUnusual ? warnCol : na',
    'alertcondition(darkBull', 'alertcondition(darkBear',
    'input.bool(true, "Show History Recap Table")',
    'input.int(20, "Number of recent signals in table", minval=1, maxval=100)',
    'if barstate.isconfirmed and (darkBull or darkBear)',
    'array.unshift(signalTimes, time)', 'array.unshift(signalPrices, close)',
    'array.size(signalTimes) > tableLookback', 'array.pop(signalTimes)',
    'if barstate.islast', 'table.clear(recap, 0, 0, 2, tableLookback + 1)',
    'syminfo.timezone', 'timeframe.period', '"LOADED: " + str.tostring(bullCount + bearCount)',
  ]) assert.ok(source.includes(fragment), `Missing ${fragment}`);
  assert.doesNotMatch(source, /\bvolume\b|strategy\.(entry|order|exit)/i);
  assert.equal(existsSync('public/ea/Dark_Orders_Candle_Body.pine'), false);
});

test('the public downloads contain only the requested standalone and combined scripts', () => {
  const { readdirSync } = require('node:fs');
  assert.deepEqual(readdirSync('public/ea').sort(), ['All_In_One.pine', 'Blackwatch_My_Session_Range.indie.txt', 'Blackwatch_My_Session_Range.pine', 'Dark_Orders_Pure_Price.pine', 'Dark_Orders_Trend_Predictor.indie.txt', 'Dark_Orders_Trend_Predictor.pine', 'Heikin_Ashi_Candles.indie.txt', 'NQ_Developing_Volume_Profile.indie.txt', 'NQ_Developing_Volume_Profile.pine', 'Session_Range_Boxes.indie.txt', 'Supertrend_HA_Tester_Research.zip', 'Trend_Predictor.pine']);
  for (const removed of ['app/dashboard/page.tsx', 'app/chart/page.tsx', 'app/ea/results/page.tsx', 'app/api/brain/route.ts', 'mt5/AlgoV1/README.txt']) {
    assert.equal(existsSync(removed), false, `${removed} should be removed`);
  }
});
