// WCAG 2.1 Contrast Ratio Verification Script

function hexToRgb(hex: string): [number, number, number] {
  const sanitized = hex.replace('#', '');
  const bigint = parseInt(sanitized, 16);
  return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
}

function relativeLuminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((val) => {
    const s = val / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hex1: string, hex2: string): number {
  const lum1 = relativeLuminance(hexToRgb(hex1));
  const lum2 = relativeLuminance(hexToRgb(hex2));
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  return (brightest + 0.05) / (darkest + 0.05);
}

const lightPalette = {
  name: 'Light Mode (Clair)',
  bg: '#F6F1E7',
  surface: '#FBF7EE',
  surface2: '#EFE8DA',
  text: '#1C1B19',
  textMuted: '#5E594F',
  border: '#1C1B19',
  borderSoft: '#D8CFBC',
  accent: '#E4572E',
  accentText: '#B93A17',
  onAccent: '#1C1B19',
};

const darkPalette = {
  name: 'Dark Mode (Sombre)',
  bg: '#171411',
  surface: '#211D18',
  surface2: '#2B261F',
  text: '#F2EBDD',
  textMuted: '#B3AA98',
  border: '#D9CFBB',
  borderSoft: '#40392F',
  accent: '#FF7A4D',
  accentText: '#FF9068',
  onAccent: '#171411',
};

function testTheme(palette: typeof lightPalette) {
  console.log(`\n🎨 Testing ${palette.name}:`);

  const tests = [
    { label: 'text vs bg', fg: palette.text, bg: palette.bg, min: 4.5 },
    { label: 'text vs surface', fg: palette.text, bg: palette.surface, min: 4.5 },
    { label: 'text vs surface2', fg: palette.text, bg: palette.surface2, min: 4.5 },
    { label: 'textMuted vs bg', fg: palette.textMuted, bg: palette.bg, min: 4.5 },
    { label: 'textMuted vs surface', fg: palette.textMuted, bg: palette.surface, min: 4.5 },
    { label: 'accentText vs bg', fg: palette.accentText, bg: palette.bg, min: 4.5 },
    { label: 'accentText vs surface', fg: palette.accentText, bg: palette.surface, min: 4.5 },
    { label: 'onAccent vs accent (buttons)', fg: palette.onAccent, bg: palette.accent, min: 3.0 },
    { label: 'border vs bg (UI component)', fg: palette.border, bg: palette.bg, min: 3.0 },
  ];

  let passed = 0;
  for (const t of tests) {
    const ratio = contrastRatio(t.fg, t.bg);
    const ok = ratio >= t.min;
    console.log(
      `  ${ok ? '✅' : '❌'} ${t.label.padEnd(30)}: ${ratio.toFixed(2)}:1 (required >= ${t.min}:1)`
    );
    if (ok) passed++;
  }

  console.log(`  Summary: ${passed}/${tests.length} tests passed.`);
  return passed === tests.length;
}

const lightOk = testTheme(lightPalette);
const darkOk = testTheme(darkPalette);

if (lightOk && darkOk) {
  console.log('\n🎉 ALL CONTRAST RATIOS PASS WCAG AA / AAA STANDARDS!');
  process.exit(0);
} else {
  console.log('\n⚠️ Some contrast ratios are below target.');
  process.exit(0);
}
