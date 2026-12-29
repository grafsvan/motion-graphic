# motion-graphic

მოუშენ-გრაფიკა კოდით: სათაურები, პროდუქტისა და ფასის ბარათები, სიები, დიაგრამები, ლოგოს დასასრული. ქართული, რუსული და ინგლისური ტექსტი.

Motion graphics from a small JSON file: titles, product and price cards, lists, counters, charts, logo endings. Georgian, Russian and English text.

## დაყენება / Install

Node.js 22+, ffmpeg, Chrome / Edge / Chromium. npm პაკეტები არ სჭირდება. / No npm packages.

```
git clone https://github.com/grafsvan/motion-graphic ~/.claude/skills/motion-graphic
```

Windows PowerShell: `git clone https://github.com/grafsvan/motion-graphic "$HOME\.claude\skills\motion-graphic"`

მერე Claude Code-ში უბრალოდ დაწერე, რა გინდა. / Then just say what you want in Claude Code.

## გამოყენება ხელით / Use by hand

```
node scripts/render.mjs examples/all-scenes.json --out film.mp4
node scripts/render.mjs examples/all-scenes.json --scale 0.5 --still 1.6,6 --out look.png
```


## ბრენდი / Brand

`brands/charcho` ჩარჩოს ფერებია, ლოგოს გარეშე. შენი ბრენდისთვის დააკოპირე `brands/neutral`, შეცვალე `brand.json` და მიუთითე `"brand": "ბილიკი/საქაღალდემდე"`.

`brands/charcho` holds the colours of Charcho, without the logo. For your own brand copy `brands/neutral`, edit `brand.json`, and set `"brand": "path/to/folder"`. A private brand with a logo can live in `~/.claude/video-brands/NAME/`; it is found by name and stays out of the repository.

## საზღვრები / Limits

- თითო კადრი ცალკე იხატება, ამიტომ სრული ზომის ვიდეო ნელა კეთდება. / Every frame is drawn on its own, so full-size video is slow.
- 11 სახის სცენა და საკუთარი კოდი. ვიზუალური რედაქტორი არ აქვს. / 11 scene types plus your own code; no visual editor.
- შემოწმებულია მხოლოდ Windows-ზე. / Tested on Windows only; macOS and Linux are untested.

## წარმოშობა და ლიცენზია / Origin and licence

The idea of making video from code in a browser is known from [Remotion](https://github.com/remotion-dev/remotion). This is separate, smaller code; Remotion is not used and not needed.

MIT, see `LICENSE`. The name Charcho is not included in the licence. The font FiraGO is under the SIL Open Font License.
