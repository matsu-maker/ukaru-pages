# ukaru-pages で作業するとき

- 取ってきたら最初に `git config core.hooksPath .githooks` を実行する（push の前に、図の取り違えの点検が動く）。
- 図の差し替えは `python3 tools/fig_guard.py swap <ページ> <科目/図の番号>` で、番号で行う。形の近さや中の文字で図を選ばない。
- 点検で止まったら push しない。`--no-verify` で飛ばさない。止まった番号を先生に報告する。
- 図の正本（ukaru-library）に図を入れたら、隣に置いて `python3 tools/fig_guard.py ledger` を実行し、台帳も一緒に push する。
- 詳しくは `python3 tools/fig_guard.py --help`。道具はこの1つだけ。別名の版を作らない。
