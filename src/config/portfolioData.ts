/// <reference types="vite/client" />
import rawPortfolioData from '../../data/data.json';

export const portfolioData = rawPortfolioData;

const assets = import.meta.glob('../../data/**/*.{png,jpg,jpeg,gif,mp4,MOV,mp3,pdf}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

export function resolveDataAsset(path?: string): string | undefined {
  if (!path) return undefined;
  if (/^(https?:|mailto:)/i.test(path)) return path;
  return assets[`../../data/${path.replace(/^\.?\//, '')}`];
}

export const resumeUrl = resolveDataAsset('MuskanDhamuriaResume.pdf');
