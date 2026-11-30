#!/usr/bin/env python3
"""Build docs/media/demo-flow.gif from the E2E flow frames.

    node tests/e2e/market-web.e2e.mjs --frames <dir>
    python3 scripts/docs/make-demo-gif.py <dir> docs/media/demo-flow.gif [font.ttf]

Every frame is a real screenshot of the web UI taken by the E2E run. The caption bar adds the
step and a fixed notice that the assets are synthetic and settlement is simulated. Needs Pillow
and a Japanese font (default: IPA P Gothic); neither is a dependency of the repository.
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

STEPS = [
    ('f01-market', 'マーケット：合成資産の一覧と状態'),
    ('f02-register', '出品者：NaFT の証憑を検査して取り込み、合成資産を登録'),
    ('f03-quote', '購入者：手数料、期限、価格情報の状態を含む見積'),
    ('f04-settled', '注文が約定し、内部台帳の上で模擬決済'),
    ('f05-relay', '市場管理者：NaFT Core の証憑失効イベントを市場へ送る'),
    ('f06-suspended', '影響を受けた資産だけが取引停止'),
    ('f07-trade-stopped', '取引画面：停止の理由と次の手順を表示'),
    ('f08-reverify', 'リスク管理者：後継の証憑を確認して再開を判断'),
    ('f09-resumed', '取引を再開。証憑の付け替えの履歴が残る'),
]
NOTICE = '合成資産・模擬決済（研究用サンドボックス。実際の価値の移動はありません）'


def main():
    frames_dir, out = Path(sys.argv[1]), Path(sys.argv[2])
    font_path = sys.argv[3] if len(sys.argv) > 3 else '/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf'
    width = 960
    big, small = ImageFont.truetype(font_path, 24), ImageFont.truetype(font_path, 17)
    images = []
    for i, (name, caption) in enumerate(STEPS, 1):
        shot = Image.open(frames_dir / (name + '.png')).convert('RGB')
        shot = shot.resize((width, round(shot.height * width / shot.width)), Image.LANCZOS)
        bar = 74
        canvas = Image.new('RGB', (width, shot.height + bar), (11, 31, 58))
        canvas.paste(shot, (0, 0))
        draw = ImageDraw.Draw(canvas)
        draw.text((18, shot.height + 10), f'{i}/{len(STEPS)}  {caption}', font=big, fill=(255, 255, 255))
        draw.text((18, shot.height + 44), NOTICE, font=small, fill=(242, 201, 76))
        images.append(canvas.quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE))
    durations = [2600] * (len(images) - 1) + [4000]
    out.parent.mkdir(parents=True, exist_ok=True)
    images[0].save(out, save_all=True, append_images=images[1:], duration=durations, loop=0, optimize=True)
    print(f'{out}: {len(images)} frames, {out.stat().st_size} bytes')


if __name__ == '__main__':
    main()
