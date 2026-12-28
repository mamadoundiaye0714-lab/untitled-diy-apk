import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  PWA_META,
  buildPwaBuilderReportUrl,
  evaluatePwaReadiness,
  isShortNameValid,
} from './pwaConfig';

test('PWA short_name respects mobile home screen length limit', () => {
  assert.equal(isShortNameValid(PWA_META.shortName), true);
  assert.equal(PWA_META.shortName.length <= 12, true);
  assert.equal(isShortNameValid(''), false);
  assert.equal(isShortNameValid('NomBeaucoupTropLong'), false);
});

test('buildPwaBuilderReportUrl encodes origin safely', () => {
  const url = buildPwaBuilderReportUrl('https://chrono.example.com/');
  assert.equal(
    url,
    'https://www.pwabuilder.com/reportcard?site=https%3A%2F%2Fchrono.example.com'
  );
  assert.equal(buildPwaBuilderReportUrl('   '), PWA_META.pwabuilderBaseUrl);
});

test('evaluatePwaReadiness reports required items accurately', () => {
  const items = evaluatePwaReadiness({
    isSecureContext: true,
    hasServiceWorkerSupport: true,
    hasActiveController: true,
    isOnline: true,
    isInstalled: false,
  });
  assert.equal(items.length, 5);
  assert.equal(items.every((item) => item.ready), true);
  const sw = items.find((item) => item.id === 'sw');
  assert.equal(sw?.detail, 'Actif et prêt pour la mise en cache');

  const insecure = evaluatePwaReadiness({
    isSecureContext: false,
    hasServiceWorkerSupport: false,
    hasActiveController: false,
    isOnline: false,
    isInstalled: false,
  });
  assert.equal(insecure.find((item) => item.id === 'https')?.ready, false);
  assert.equal(insecure.find((item) => item.id === 'sw')?.ready, false);
});

test('public/ contains all required PWABuilder icons and screenshots', () => {
  const requiredFiles = [
    'icon.svg',
    'apple-touch-icon.png',
    'pwa-192x192.png',
    'pwa-512x512.png',
    'pwa-maskable-512x512.png',
    'screenshot-wide.png',
    'screenshot-narrow.png',
  ];
  for (const filename of requiredFiles) {
    const full = path.resolve(process.cwd(), 'public', filename);
    assert.equal(fs.existsSync(full), true, `Missing public/${filename}`);
    assert.equal(fs.statSync(full).size > 1000, true, `Empty public/${filename}`);
  }
});

test('vite.config.ts defines separate any and maskable icons and manifest metadata', () => {
  const cfg = fs.readFileSync(path.resolve(process.cwd(), 'vite.config.ts'), 'utf8');
  assert.equal(cfg.includes("manifestFilename: 'manifest.webmanifest'"), true);
  assert.equal(cfg.includes("purpose: 'maskable'"), true);
  assert.equal(cfg.includes("purpose: 'any'"), true);
  assert.equal(cfg.includes("purpose: 'any maskable'"), false);
  assert.equal(cfg.includes("form_factor: 'wide'"), true);
  assert.equal(cfg.includes("form_factor: 'narrow'"), true);
  assert.equal(cfg.includes('shortcuts:'), true);
});
