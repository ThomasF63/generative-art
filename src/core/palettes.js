// Palettes : fond (bg), encre (ink) et couleurs d'aplat.
export const PALETTES = {
  terre: { name: 'Terre cuite', bg: '#EFE3CF', ink: '#2B2320', colors: ['#C4553A', '#E0A33B', '#7D8F69', '#2F5D62', '#D9A79A'] },
  majorelle: { name: 'Majorelle', bg: '#F2E8D5', ink: '#1D1B3A', colors: ['#2B3FA0', '#E4B33C', '#D8553B', '#EDA9A0', '#1E7A6D'] },
  desert: { name: 'Désert', bg: '#F0DCC0', ink: '#3A2418', colors: ['#B5532E', '#E3B778', '#8A3B2A', '#5E6B4E', '#F2C6A0'] },
  riso: { name: 'Riso', bg: '#F6F0E4', ink: '#20202A', colors: ['#FF5A4E', '#0F6FB8', '#F6C445', '#1FA67A', '#F29BB8'] },
  sauge: { name: 'Sauge', bg: '#E9E6D8', ink: '#26302A', colors: ['#6F8463', '#C97F5B', '#D9B44A', '#3F5348', '#E7C3B3'] },
  bauhaus: { name: 'Bauhaus', bg: '#EDE6D6', ink: '#111111', colors: ['#D83A2B', '#1E4FA3', '#F0BE2E', '#161616', '#C9BFA8'] },
  sorbet: { name: 'Sorbet', bg: '#FBEFE3', ink: '#3B2C3F', colors: ['#F08A6B', '#F5C26B', '#8FC1B5', '#B79ADB', '#EF6F8E'] },
  nuit: { name: 'Nuit', bg: '#1F2233', ink: '#F1E6D0', colors: ['#E4683F', '#F0B94B', '#4FA39A', '#C9B6E4', '#F1E6D0'] },
};

export function mix(hex, target, t) {
  const a = parseInt(hex.slice(1), 16), b = parseInt(target.slice(1), 16);
  const ch = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
