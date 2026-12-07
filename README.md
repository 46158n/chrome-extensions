# chrome-extensions

個人用 Chrome Extension をまとめて管理するリポジトリ。すべて Manifest V3 / plain JS で、ビルドツールは不要。

## インストール方法（共通）

1. `chrome://extensions` を開く
2. 右上の **デベロッパーモード** をオン
3. **パッケージ化されていない拡張機能を読み込む** → 対象の `extensions/<name>/` ディレクトリを選択

ファイルを編集した後は、拡張機能カードの更新ボタンをクリックして反映する。

## Extensions

### [URL Cleaner](extensions/amazon-url-cleaner/)

サイトごとのルールに基づき、URL の正規化や追跡系クエリパラメータの削除を行う。

現在は Amazon の商品 URL を `/dp/ASIN` 形式にリダイレクトし、楽天の URL から追跡系クエリパラメータを削除する。

| 変換前 | 変換後 |
|---|---|
| `amazon.co.jp/商品名/dp/B08XYZ1234/ref=...?foo=bar` | `amazon.co.jp/dp/B08XYZ1234` |
| `amazon.com/gp/product/B08XYZ1234?tag=...` | `amazon.com/dp/B08XYZ1234` |
| `item.rakuten.co.jp/shop/item/?scid=...&iasid=...` | `item.rakuten.co.jp/shop/item/` |

対応ドメイン: `amazon.co.jp`, `amazon.com`, `rakuten.co.jp`

### [url-memo-line](extensions/url-memo-line/)

登録したドメインでだけ、ページ右下に 1 行メモを表示する。

- ツールバーの拡張機能アイコンから、開いているページのドメインを登録 / 保存 / 解除できる
- オプションページで登録済みドメインとメモを一覧編集できる
- URL はドメイン単位で判定し、パスやクエリ、ハッシュ部分は無視する
- 対応 URL: `http://` / `https://`

### [price-compare](extensions/price-compare/)

商品ページの右下に「価格比較」ボタンを出し、押すと他のショップで同じ商品名を検索して上位 3 件の価格を差額つきで表示する。

- 対応サイト: Amazon.co.jp / ヨドバシ.com（どちらで開いても、もう一方を検索する）
- 比較先はアダプタ方式。`sites.js` の `SITES` にサイトを 1 つ足し、`manifest.json` の `host_permissions` と `content_scripts.matches` に同じホストを加えると増やせる
