import fs from 'fs';
import path from 'path';
import { createWriteStream } from 'fs';
import { pipeline } from 'stream/promises';
import https from 'https';
import http from 'http';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const LOGOS_DIR = path.join(ROOT, 'site', 'public', 'logos');
const OUTPUT_DIR = path.join(ROOT, 'site', 'public', 'data');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'companies.json');

const GITHUB_API_BASE = 'https://api.github.com/repos/snehasishroy/leetcode-companywise-interview-questions/contents';
const RAW_BASE = 'https://raw.githubusercontent.com/snehasishroy/leetcode-companywise-interview-questions/master';

const DELAY_MS = 50;

fs.mkdirSync(LOGOS_DIR, { recursive: true });
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

function getRequestHeaders(url) {
  const headers = {
    'User-Agent': 'CS-Next-ByCompany-Ingest/1.0',
    'Accept': 'text/plain,application/json,*/*',
  };

  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' && parsed.hostname === 'api.github.com') {
      headers['Accept'] = 'application/vnd.github+json';
      headers['X-GitHub-Api-Version'] = '2022-11-28';
      const token = process.env.GITHUB_TOKEN?.trim();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }
  } catch {
  }

  return headers;
}

function fetchText(url) {
  return new Promise((resolve, reject) => {
    const proto = url.startsWith('https') ? https : http;
    const req = proto.get(url, {
      headers: getRequestHeaders(url),
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        const nextUrl = new URL(res.headers.location, url).href;
        res.resume();
        resolve(fetchText(nextUrl));
        return;
      }
      if (res.statusCode !== 200) {
        res.resume();
        const remaining = res.headers['x-ratelimit-remaining'];
        const reset = res.headers['x-ratelimit-reset'];
        const rateHint =
          (res.statusCode === 403 || res.statusCode === 429) && remaining !== undefined
            ? ` (rate-limit remaining: ${remaining}${reset ? `, reset epoch: ${reset}` : ''})`
            : '';
        reject(new Error(`HTTP ${res.statusCode} for ${url}${rateHint}`));
        return;
      }
      let data = '';
      res.setEncoding('utf8');
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => resolve(data));
    });
    req.on('error', reject);
    req.setTimeout(15000, () => { req.destroy(new Error(`Timeout: ${url}`)); });
  });
}

function fetchBinary(url, destPath) {
  return new Promise((resolve, reject) => {
    const proto = url.startsWith('https') ? https : http;
    const req = proto.get(url, {
      headers: { 'User-Agent': 'CS-Next-ByCompany-Ingest/1.0' },
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        resolve(fetchBinary(res.headers.location, destPath));
        return;
      }
      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error(`HTTP ${res.statusCode}`));
        return;
      }
      const fileStream = createWriteStream(destPath);
      res.pipe(fileStream);
      fileStream.on('finish', () => resolve(true));
      fileStream.on('error', reject);
    });
    req.on('error', reject);
    req.setTimeout(15000, () => { req.destroy(new Error('Timeout')); });
  });
}

function parseCsv(text) {
  const lines = text.trim().split('\n');
  if (lines.length < 2) return [];
  
  const headers = parseCsvRow(lines[0]);
  const rows = [];
  
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const values = parseCsvRow(line);
    const row = {};
    headers.forEach((h, idx) => {
      row[h.trim()] = (values[idx] || '').trim();
    });
    rows.push(row);
  }
  return rows;
}

function parseCsvRow(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

function toDisplayName(slug) {
  const overrides = {
    'ibm': 'IBM', 'amd': 'AMD', 'jpmorgan': 'JPMorgan',
    'adp': 'ADP', 'sap': 'SAP', 'hpe': 'HPE', 'vmware': 'VMware',
    'ntt-data': 'NTT Data', 'bmc': 'BMC', 'dbs': 'DBS', 'dhl': 'DHL',
    'ge-healthcare': 'GE Healthcare', 'hcl': 'HCL', 'bnp-paribas': 'BNP Paribas',
    'jpmorgan-chase': 'JPMorgan Chase', 'usaa': 'USAA', 'td': 'TD',
    'att': 'AT&T', 'yelp': 'Yelp', 'lyft': 'Lyft', 'uber': 'Uber',
    'doordash': 'DoorDash', 'airbnb': 'Airbnb',
  };
  if (overrides[slug]) return overrides[slug];
  
  return slug
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

async function fetchLogo(slug, displayName) {
  const destPng = path.join(LOGOS_DIR, `${slug}.png`);
  const destSvg = path.join(LOGOS_DIR, `${slug}.svg`);
  
  if (fs.existsSync(destPng) || fs.existsSync(destSvg)) {
    return fs.existsSync(destPng) ? `/logos/${slug}.png` : `/logos/${slug}.svg`;
  }
  
  const domainGuess = slug.replace(/-/g, '') + '.com';
  const altDomainGuess = slug.replace(/-inc$/, '').replace(/-/g, '') + '.com';
  
  const clearbitCandidates = [
    `https://logo.clearbit.com/${domainGuess}?size=128`,
    `https://logo.clearbit.com/${altDomainGuess}?size=128`,
    ...getSpecialDomains(slug),
  ].filter(Boolean);
  
  for (const url of clearbitCandidates) {
    try {
      await fetchBinary(url, destPng);
      const stat = fs.statSync(destPng);
      if (stat.size > 500) {
        return `/logos/${slug}.png`;
      }
      fs.unlinkSync(destPng);
    } catch (e) {
    }
  }
  
  try {
    const faviconUrl = `https://www.google.com/s2/favicons?domain=${domainGuess}&sz=64`;
    await fetchBinary(faviconUrl, destPng);
    const stat = fs.statSync(destPng);
    if (stat.size > 200) {
      return `/logos/${slug}.png`;
    }
    fs.unlinkSync(destPng);
  } catch (e) {
  }
  
  return null;
}

function getSpecialDomains(slug) {
  const map = {
    'google': ['https://logo.clearbit.com/google.com?size=128'],
    'amazon': ['https://logo.clearbit.com/amazon.com?size=128'],
    'facebook': ['https://logo.clearbit.com/facebook.com?size=128'],
    'meta': ['https://logo.clearbit.com/meta.com?size=128'],
    'apple': ['https://logo.clearbit.com/apple.com?size=128'],
    'microsoft': ['https://logo.clearbit.com/microsoft.com?size=128'],
    'netflix': ['https://logo.clearbit.com/netflix.com?size=128'],
    'uber': ['https://logo.clearbit.com/uber.com?size=128'],
    'lyft': ['https://logo.clearbit.com/lyft.com?size=128'],
    'airbnb': ['https://logo.clearbit.com/airbnb.com?size=128'],
    'twitter': ['https://logo.clearbit.com/twitter.com?size=128'],
    'linkedin': ['https://logo.clearbit.com/linkedin.com?size=128'],
    'salesforce': ['https://logo.clearbit.com/salesforce.com?size=128'],
    'oracle': ['https://logo.clearbit.com/oracle.com?size=128'],
    'adobe': ['https://logo.clearbit.com/adobe.com?size=128'],
    'intel': ['https://logo.clearbit.com/intel.com?size=128'],
    'nvidia': ['https://logo.clearbit.com/nvidia.com?size=128'],
    'ibm': ['https://logo.clearbit.com/ibm.com?size=128'],
    'atlassian': ['https://logo.clearbit.com/atlassian.com?size=128'],
    'slack': ['https://logo.clearbit.com/slack.com?size=128'],
    'stripe': ['https://logo.clearbit.com/stripe.com?size=128'],
    'shopify': ['https://logo.clearbit.com/shopify.com?size=128'],
    'spotify': ['https://logo.clearbit.com/spotify.com?size=128'],
    'tiktok': ['https://logo.clearbit.com/tiktok.com?size=128'],
    'bytedance': ['https://logo.clearbit.com/bytedance.com?size=128'],
    'doordash': ['https://logo.clearbit.com/doordash.com?size=128'],
    'coinbase': ['https://logo.clearbit.com/coinbase.com?size=128'],
    'robinhood': ['https://logo.clearbit.com/robinhood.com?size=128'],
    'snap': ['https://logo.clearbit.com/snap.com?size=128'],
    'snapchat': ['https://logo.clearbit.com/snap.com?size=128'],
    'pinterest': ['https://logo.clearbit.com/pinterest.com?size=128'],
    'reddit': ['https://logo.clearbit.com/reddit.com?size=128'],
    'dropbox': ['https://logo.clearbit.com/dropbox.com?size=128'],
    'box': ['https://logo.clearbit.com/box.com?size=128'],
    'twilio': ['https://logo.clearbit.com/twilio.com?size=128'],
    'zoom': ['https://logo.clearbit.com/zoom.us?size=128'],
    'palantir': ['https://logo.clearbit.com/palantir.com?size=128'],
    'databricks': ['https://logo.clearbit.com/databricks.com?size=128'],
    'snowflake': ['https://logo.clearbit.com/snowflake.com?size=128'],
    'datadog': ['https://logo.clearbit.com/datadoghq.com?size=128'],
    'confluent': ['https://logo.clearbit.com/confluent.io?size=128'],
    'elastic': ['https://logo.clearbit.com/elastic.co?size=128'],
    'mongodb': ['https://logo.clearbit.com/mongodb.com?size=128'],
    'cloudflare': ['https://logo.clearbit.com/cloudflare.com?size=128'],
    'palo-alto-networks': ['https://logo.clearbit.com/paloaltonetworks.com?size=128'],
    'crowdstrike': ['https://logo.clearbit.com/crowdstrike.com?size=128'],
    'servicenow': ['https://logo.clearbit.com/servicenow.com?size=128'],
    'workday': ['https://logo.clearbit.com/workday.com?size=128'],
    'jpmorgan': ['https://logo.clearbit.com/jpmorganchase.com?size=128'],
    'jpmorgan-chase': ['https://logo.clearbit.com/jpmorganchase.com?size=128'],
    'goldman-sachs': ['https://logo.clearbit.com/goldmansachs.com?size=128'],
    'morgan-stanley': ['https://logo.clearbit.com/morganstanley.com?size=128'],
    'american-express': ['https://logo.clearbit.com/americanexpress.com?size=128'],
    'bank-of-america': ['https://logo.clearbit.com/bankofamerica.com?size=128'],
    'wells-fargo': ['https://logo.clearbit.com/wellsfargo.com?size=128'],
    'cisco': ['https://logo.clearbit.com/cisco.com?size=128'],
    'vmware': ['https://logo.clearbit.com/vmware.com?size=128'],
    'tesla': ['https://logo.clearbit.com/tesla.com?size=128'],
    'samsung': ['https://logo.clearbit.com/samsung.com?size=128'],
    'huawei': ['https://logo.clearbit.com/huawei.com?size=128'],
    'tata-consultancy-services': ['https://logo.clearbit.com/tcs.com?size=128'],
    'infosys': ['https://logo.clearbit.com/infosys.com?size=128'],
    'wipro': ['https://logo.clearbit.com/wipro.com?size=128'],
    'accenture': ['https://logo.clearbit.com/accenture.com?size=128'],
    'capgemini': ['https://logo.clearbit.com/capgemini.com?size=128'],
    'deloitte': ['https://logo.clearbit.com/deloitte.com?size=128'],
    'pwc': ['https://logo.clearbit.com/pwc.com?size=128'],
    'kpmg': ['https://logo.clearbit.com/kpmg.com?size=128'],
    'mckinsey': ['https://logo.clearbit.com/mckinsey.com?size=128'],
    'akuna-capital': ['https://logo.clearbit.com/akunacapital.com?size=128'],
    'jane-street': ['https://logo.clearbit.com/janestreet.com?size=128'],
    'two-sigma': ['https://logo.clearbit.com/twosigma.com?size=128'],
    'de-shaw': ['https://logo.clearbit.com/deshaw.com?size=128'],
    'citadel': ['https://logo.clearbit.com/citadel.com?size=128'],
    'optiver': ['https://logo.clearbit.com/optiver.com?size=128'],
    'hudson-river-trading': ['https://logo.clearbit.com/hudson-trading.com?size=128'],
    'imc': ['https://logo.clearbit.com/imc.com?size=128'],
    'aqr-capital-management': ['https://logo.clearbit.com/aqr.com?size=128'],
    'uber-eats': ['https://logo.clearbit.com/ubereats.com?size=128'],
    'grammarly': ['https://logo.clearbit.com/grammarly.com?size=128'],
    'anthropic': ['https://logo.clearbit.com/anthropic.com?size=128'],
    'openai': ['https://logo.clearbit.com/openai.com?size=128'],
    'cohere': ['https://logo.clearbit.com/cohere.com?size=128'],
    'mistral': ['https://logo.clearbit.com/mistral.ai?size=128'],
  };
  return map[slug] || [];
}

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
  console.log('CS-Next ByCompany ingest starting...');
  console.log('Source: snehasishroy/leetcode-companywise-interview-questions (July 2026)');
  
  console.log('\nFetching company directory list...');
  let contents;
  try {
    const json = await fetchText(GITHUB_API_BASE);
    contents = JSON.parse(json);
  } catch (e) {
    console.error('Failed to fetch repo contents:', e.message);
    process.exit(1);
  }
  
  const companyDirs = contents
    .filter(item => item.type === 'dir')
    .map(item => item.name)
    .sort();
  
  console.log(`Found ${companyDirs.length} company directories`);
  
  const companies = [];
  const errors = [];
  
  for (let i = 0; i < companyDirs.length; i++) {
    const slug = companyDirs[i];
    const displayName = toDisplayName(slug);
    
    process.stdout.write(`  [${i + 1}/${companyDirs.length}] ${displayName}... `);
    
    const csvUrl = `${RAW_BASE}/${slug}/all.csv`;
    let csvText;
    try {
      csvText = await fetchText(csvUrl);
    } catch (e) {
      console.log(`WARN: no all.csv (${e.message})`);
      errors.push({ slug, error: e.message });
      continue;
    }
    
    const rows = parseCsv(csvText);
    if (rows.length === 0) {
      console.log('WARN: empty CSV');
      continue;
    }
    
    const questionMap = rows
      .filter(row => row['Title'] && row['URL'])
      .map(row => ({
        id: parseInt(row['ID'] || '0', 10) || 0,
        title: row['Title'] || '',
        difficulty: row['Difficulty'] || 'Unknown',
        frequency: parseFloat((row['Frequency %'] || '0').replace('%', '')) || 0,
        acceptance: parseFloat((row['Acceptance %'] || '0').replace('%', '')) || 0,
        leetcode_url: row['URL'] || '',
      }))
      .reduce((map, q) => {
        const existing = map.get(q.id);
        if (!existing) {
          map.set(q.id, q);
        } else if (q.frequency > existing.frequency) {
          map.delete(q.id);
          map.set(q.id, q);
        }
        return map;
      }, new Map());

    const questions = Array.from(questionMap.values())
      .sort((a, b) => b.frequency - a.frequency);
    
    let logoPath = null;
    try {
      logoPath = await fetchLogo(slug, displayName);
    } catch (e) {
    }
    
    companies.push({
      slug,
      displayName,
      logo: logoPath,
      questionCount: questions.length,
      questions,
    });
    
    console.log(`${questions.length} questions${logoPath ? ', logo cached' : ', no logo'}`);
    
    await sleep(DELAY_MS);
  }
  
  companies.sort((a, b) => a.displayName.localeCompare(b.displayName));
  
  const output = {
    generatedAt: new Date().toISOString(),
    source: 'snehasishroy/leetcode-companywise-interview-questions',
    sourceDate: '2026-07-12',
    totalCompanies: companies.length,
    companies,
  };
  
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(output, null, 2), 'utf8');
  
  console.log('\nIngest complete.');
  console.log(`   Companies: ${companies.length}`);
  console.log(`   Errors/skipped: ${errors.length}`);
  console.log(`   Output: ${OUTPUT_FILE}`);
  
  if (errors.length > 0) {
    console.log('\nErrors:');
    errors.forEach(e => console.log(`   ${e.slug}: ${e.error}`));
  }
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
