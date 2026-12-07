name: パネル向けチェック
on:
  push:
    paths: ['index.html', '.github/panel-check.js', '.github/workflows/panel-check.yml']
  workflow_dispatch:
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm install --no-save acorn@8
      - run: node .github/panel-check.js | tee result.txt
      - name: ntfyに知らせる
        if: failure()
        env:
          T: ${{ secrets.NTFY_TOPIC }}
          U: ${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}
        run: |
          node -e "fetch('https://ntfy.sh/', { method: 'POST', body: JSON.stringify({ topic: process.env.T, title: '船舶情報：パネルで動かない書き方があります', message: require('fs').readFileSync('result.txt', 'utf8').slice(0, 3500), tags: ['warning'], click: process.env.U }) }).then(r => console.log('ntfy', r.status))"
