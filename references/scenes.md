# The spec

```json
{ "brand": "charcho", "size": "9:16", "fps": 30, "audio": "voice.mp3", "scenes": [ { "type": "title", "duration": 3, "title": "..." } ] }
```

`size`: `9:16`, `4:5`, `1:1`, `16:9` or `"1280x720"`. `brand`: a name in `brands/` or a path. Paths are relative to the spec.

**Every scene:** `type`, `duration` (s), `tone`, `transition` (into this scene), `transitionTime` (0.5). Scenes overlap by the transition.

- `tone`: `brand` (dark brand colour), `light`, `page` (near white), `surface` (warm grey), `ink` (near black), `clear` (transparent)
- `transition`: `cut`, `fade`, `slide`, `up`, `wipe`, `iris`

| type | fields |
|---|---|
| `title` | `title`, `text`, `eyebrow` (small line above), `align: "low"` |
| `photo` | `image`, `title`, `text` - full picture, text low |
| `split` | `image`, `title`, `text`, `eyebrow` - half colour, half photo |
| `product` | `image`, `title`, `text`, `eyebrow`, `price`, `oldPrice` |
| `list` | `title`, `items` [text], `gap` (s between items) |
| `stat` | `value` (number), `prefix`, `suffix`, `text`, `eyebrow` |
| `chart` | `title`, `data` [{`label`, `value`}], `highlight` (index), `suffix`, `source` |
| `quote` | `text`, `by` |
| `logo` | `text`, `url` (`false` hides it), `height` |
| `lower` | `title`, `text` - a name strip; with `tone: "clear"` and `--alpha` |
| `code` | `file` - your own scene |

Pictures also take `fit` (`cover`, `contain`), `focus` (`"50% 20%"`) and `move` (`in`, `out`, `none`).

**Command:** `node scripts/render.mjs spec.json` with `--out`, `--size`, `--fps`, `--scale 0.5`, `--still 1,3`, `--check`, `--audio FILE`, `--brand PATH`, `--alpha` (`.webm`, or `.mov` for editors).
