// NFR-001/NFR-005: desktop Lighthouse gates on the built site, served exactly as Pages will serve it.
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1];
const base = `http://localhost:4174${repo ? `/${repo}/` : '/'}`;

module.exports = {
  ci: {
    collect: {
      startServerCommand: 'npm run preview -- --port 4174 --strictPort',
      startServerReadyPattern: 'Local',
      url: [base, `${base}#/problems`, `${base}#/problems/w01-01`, `${base}#/problems/w01-01/solve`, `${base}#/patterns`, `${base}#/sd`, `${base}#/sd/w00-d1`, `${base}#/sd/topics`, `${base}#/sd/topics/sd-radio`],
      numberOfRuns: 1,
      settings: { preset: 'desktop' },
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.9 }],
        'categories:accessibility': ['error', { minScore: 0.95 }],
      },
    },
    upload: { target: 'filesystem', outputDir: '.lighthouseci' },
  },
};
