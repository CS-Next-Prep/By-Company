import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const validateScript = path.join(__dirname, 'validate.mjs');
const tempDir = path.join(__dirname, 'temp-test-data');

if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir);
}

function runTest(name, dataFiles, expectedToFail) {
  console.log(`\nRunning test: ${name}`);
  const env = { ...process.env };
  
  if (dataFiles.companies) {
    const p = path.join(tempDir, 'companies.json');
    fs.writeFileSync(p, JSON.stringify(dataFiles.companies));
    env.TEST_COMPANIES_FILE = p;
  }
  if (dataFiles.companiesIndex) {
    const p = path.join(tempDir, 'companies-index.json');
    fs.writeFileSync(p, JSON.stringify(dataFiles.companiesIndex));
    env.TEST_COMPANIES_INDEX_FILE = p;
  }
  if (dataFiles.questionsIndex) {
    const p = path.join(tempDir, 'questions-index.json');
    fs.writeFileSync(p, JSON.stringify(dataFiles.questionsIndex));
    env.TEST_QUESTIONS_INDEX_FILE = p;
  }
  if (dataFiles.globalSurprise) {
    const p = path.join(tempDir, 'global-surprise.json');
    fs.writeFileSync(p, JSON.stringify(dataFiles.globalSurprise));
    env.TEST_GLOBAL_SURPRISE_FILE = p;
  }

  try {
    const output = execSync(`node ${validateScript}`, { env, encoding: 'utf8', stdio: 'pipe' });
    if (expectedToFail) {
      console.error(`[ERROR] Test "${name}" failed. Expected validation to fail, but it passed.`);
      process.exit(1);
    } else {
      console.log(`[SUCCESS] Test "${name}" passed.`);
    }
  } catch (err) {
    if (expectedToFail) {
      console.log(`[SUCCESS] Test "${name}" passed. Validation correctly caught the errors:\n  -> ${err.stderr.trim().split('\n')[0]}`);
    } else {
      console.error(`[ERROR] Test "${name}" failed. Expected validation to pass, but it failed with:\n${err.stderr}`);
      process.exit(1);
    }
  }
}

runTest('Negative questionCount', {
  companies: { companies: [] },
  companiesIndex: {
    companies: [{ slug: 'test', displayName: 'Test', questionCount: -1 }]
  },
  questionsIndex: { questions: [] }
}, true);

runTest('Empty slug string', {
  companies: { companies: [] },
  companiesIndex: {
    companies: [{ slug: '   ', displayName: 'Test', questionCount: 1 }]
  },
  questionsIndex: { questions: [] }
}, true);

runTest('Null question in questions-index.json', {
  companies: { companies: [] },
  companiesIndex: { companies: [] },
  questionsIndex: {
    questions: [null]
  }
}, true);

runTest('Company reference does not exist in validSlugs', {
  companies: { companies: [] },
  companiesIndex: {
    companies: [{ slug: 'google', displayName: 'Google', questionCount: 1 }]
  },
  questionsIndex: {
    questions: [
      {
        id: 1,
        title: 'Two Sum',
        companies: [{ slug: 'facebook' }]
      }
    ]
  }
}, true);

runTest('Empty companies array in questions-index.json', {
  companies: { companies: [] },
  companiesIndex: { companies: [] },
  questionsIndex: {
    questions: [
      { id: 1, title: 'Two Sum', companies: [] }
    ]
  }
}, true);

const validGlobalSurprise = {
  questions: [
    {
      id: 1,
      title: 'Two Sum',
      difficulty: 'Easy',
      frequency: 100,
      leetcode_url: 'https://leetcode.com/problems/two-sum',
      finalWeight: Math.log1p(100),
    }
  ]
};

runTest('Missing questions array in global-surprise.json', {
  companies: { companies: [] },
  companiesIndex: { companies: [] },
  questionsIndex: { questions: [] },
  globalSurprise: {}
}, true);

runTest('Invalid finalWeight in global-surprise.json', {
  companies: { companies: [] },
  companiesIndex: { companies: [] },
  questionsIndex: { questions: [] },
  globalSurprise: {
    questions: [{ ...validGlobalSurprise.questions[0], finalWeight: 0 }]
  }
}, true);

runTest('Valid global-surprise.json should pass', {
  companies: { companies: [] },
  companiesIndex: { companies: [] },
  questionsIndex: { questions: [] },
  globalSurprise: validGlobalSurprise
}, false);

runTest('Valid data should pass', {
  companies: {
    companies: [
      {
        slug: 'google',
        displayName: 'Google',
        questions: [
          { id: 1, title: 'Two Sum', difficulty: 'Easy', frequency: 100, acceptance: 50.5, leetcode_url: 'https://leetcode.com/problems/two-sum' }
        ]
      }
    ]
  },
  companiesIndex: {
    companies: [{ slug: 'google', displayName: 'Google', questionCount: 1 }]
  },
  questionsIndex: {
    questions: [
      {
        id: 1,
        title: 'Two Sum',
        companies: [{ slug: 'google' }]
      }
    ]
  }
}, false);

fs.rmSync(tempDir, { recursive: true, force: true });
console.log('\nAll tests passed successfully.');
