// Segment order: top, upper-left, upper-right, middle, lower-left, lower-right, bottom.
const DIGITS = ['1110111', '0010010', '1011101', '1011011', '0111010',
  '1101011', '1101111', '1010010', '1111111', '1111011'];

const SEGMENTS = [
  [.5, .08], [.12, .27], [.88, .27], [.5, .5],
  [.12, .73], [.88, .73], [.5, .92],
];

export const BP_SCAN_ROWS = [
  { key: 'systolic', label: '수축기', top: 0, height: .31, min: 60, max: 250 },
  { key: 'diastolic', label: '이완기', top: .32, height: .31, min: 40, max: 150 },
  { key: 'pulse', label: '맥박', top: .745, height: .235, min: 30, max: 250 },
];

export function readLcdRow({ data, width, height }) {
  const gray = new Uint8Array(width * height);
  const hist = new Uint32Array(256);
  for (let i = 0; i < gray.length; i += 1) {
    gray[i] = (data[i * 4] * 3 + data[i * 4 + 1] * 6 + data[i * 4 + 2]) / 10;
    hist[gray[i]] += 1;
  }

  function percentile(fraction) {
    let count = 0;
    return hist.findIndex(frequency => (count += frequency) >= fraction * gray.length);
  }

  const dark = percentile(.035);
  const light = percentile(.8);
  if (light - dark < 26) return null;
  const cutoff = (dark + light) / 2;
  const isDark = (x, y) => gray[y * width + x] < cutoff;
  const columns = Array.from({ length: width }, (_, x) => {
    let count = 0;
    for (let y = 0; y < height; y += 1) count += isDark(x, y);
    return count >= height * .06;
  });

  const digits = [];
  for (let left = 0; left < width; left += 1) {
    if (!columns[left]) continue;
    let right = left;
    while (columns[right + 1]) right += 1;
    const digitWidth = right - left + 1;
    if (digitWidth >= height * .08) {
      if (left === 0 || right === width - 1) return null;
      let top = height;
      let bottom = 0;
      for (let y = 0; y < height; y += 1) {
        let count = 0;
        for (let x = left; x <= right; x += 1) count += isDark(x, y);
        if (count < digitWidth * .2) continue;
        top = Math.min(top, y);
        bottom = y;
      }
      const digitHeight = bottom - top + 1;
      if (digitHeight < height * .55 || digitWidth > digitHeight * .9) return null;
      const bit = ([u, v]) => {
        let ink = 0;
        for (const dx of [-.05, 0, .05]) {
          for (const dy of [-.045, 0, .045]) {
            ink += isDark(Math.round(left + (digitWidth - 1) * (u + dx)),
              Math.round(top + (digitHeight - 1) * (v + dy)));
          }
        }
        return ink >= 5 ? '1' : '0';
      };
      const digit = digitWidth < digitHeight * .27
        ? (bit([.5, .25]) === '1' && bit([.5, .75]) === '1' ? 1 : -1)
        : DIGITS.indexOf(SEGMENTS.map(bit).join(''));
      if (digit < 0) return null;
      digits.push(digit);
    }
    left = right;
  }
  if (digits.length < 2 || digits.length > 3 || digits[0] === 0) return null;
  return Number(digits.join(''));
}
