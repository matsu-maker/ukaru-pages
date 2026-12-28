# ukaru-pages で作業するとき

- 取ってきたら最初に `git config core.hooksPath .githooks` を実行する（push の前に、図の取り違えと、ページの壊れの点検が動く）。
- 図の差し替えは `python3 tools/fig_guard.py swap <ページ> <科目/図の番号>` で、番号で行う。形の近さや中の文字で図を選ばない。
- 点検で止まったら push しない。`--no-verify` で飛ばさない。止まった番号を先生に報告する。
- ページを直すとき（claude.ai の管理ページ・共有ページも同じ）は、3回確かめる。
  1. 直し始める前：`python3 tools/fig_guard.py same <手元の控え> <公開中の sha256>`。違うと出た控えからは直さない（余分な改行だけなら `--fix` で取れる）。
  2. 出す前：`python3 tools/fig_guard.py check <直す前> <直した後>`。止まったら出さない。「減ったもの」は、わざとかどうかを見る。そのうえで出す直前に、公開中の sha256 をもう一度読み、1 の `same` を手元の控えでやり直す。違うと出たら（作業の間に、ほかのチャットが直している）、公開中の最新を読み直して自分の直しを重ね直し、`check` からやり直す。版の番号だけ新しくして、古い控えのまま出さない。
  3. 出したあと：1 と同じ `same` で、公開中のものが手元の直した版と同じか見る。
- 新しいミスが見つかったら、`tools/fig_guard.py` の `broken` に調べを足し、`MISSES` にわざと壊した見本を1つ足す。`python3 tools/fig_guard.py selftest` で止まることを確かめてから push する（公開のリポジトリなので、生徒の呼び名は書かない）。
- 図の正本（ukaru-library）に図を入れたら、隣に置いて `python3 tools/fig_guard.py ledger` を実行し、台帳も一緒に push する。
- 詳しくは `python3 tools/fig_guard.py --help`。道具はこの1つだけ。別名の版を作らない。
