#!/usr/bin/env node

import { existsSync, readFileSync, writeFileSync } from 'fs';
import tls from 'tls';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { applyHistory, withManualPreviousNames } from './history.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SOURCE_URL = 'https://qr.nspk.ru/proxyapp/c2bmembers.json';
const OUTPUT_PATH = resolve(__dirname, '../data/banks.json');
const MANUAL_NAMES_PATH = resolve(__dirname, '../data/manual-previous-names.json');
// qr.nspk.ru uses a certificate issued by the Russian Trusted Root CA (Ministry of Digital
// Development), which is not included in Node.js/OS default trust stores.
// Source: https://gu-st.ru/content/lending/russian_trusted_root_ca_pem.crt
// SHA-256: D2:6D:2D:02:31:B7:C3:9F:92:CC:73:85:12:BA:54:10:35:19:E4:40:5D:68:B5:BD:70:3E:97:88:CA:8E:CF:31
const EXTRA_CA_PATH = resolve(__dirname, '../certs/russian_trusted_root_ca.pem');

tls.setDefaultCACertificates([
    ...tls.getCACertificates('default'),
    readFileSync(EXTRA_CA_PATH, 'utf8'),
]);

function extractId(schema) {
    if (!schema) return null;
    const match = schema.match(/(\d+)$/);
    return match ? match[1] : schema;
}

function transform(raw) {
    return {
        version: raw.version ?? '1.0',
        updatedAt: new Date().toISOString(),
        banks: (raw.dictionary ?? []).map((item) => ({
            id: extractId(item.schema),
            name: item.bankName,
            logo: item.logoURL ?? null,
            schema: item.schema ?? null,
            package: item.package_name ?? null,
            isDrActive: item.isDrActive ?? false,
            isWebClientActive: item.isWebClientActive === true || item.isWebClientActive === 'true',
            webClientUrl: item.webClientUrl ?? null,
        })),
    };
}

const response = await fetch(SOURCE_URL);
if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
}

const raw = await response.json();
const previous = existsSync(OUTPUT_PATH) ? JSON.parse(readFileSync(OUTPUT_PATH, 'utf8')) : null;
const data = transform(raw);
Object.assign(data, applyHistory(previous, data.banks, data.updatedAt));
data.banks = withManualPreviousNames(data.banks, JSON.parse(readFileSync(MANUAL_NAMES_PATH, 'utf8')));

// updatedAt must reflect when the data actually changed, not when it was fetched.
const contentOf = ({ version, banks, removedBanks }) => JSON.stringify({ version, banks, removedBanks });

if (previous && contentOf(previous) === contentOf(data)) {
    console.log(`No changes in ${data.banks.length} banks, keeping updatedAt=${previous.updatedAt}`);
} else {
    writeFileSync(OUTPUT_PATH, JSON.stringify(data, null, 2) + '\n', 'utf8');
    console.log(`Updated ${data.banks.length} banks → ${OUTPUT_PATH}`);
}
