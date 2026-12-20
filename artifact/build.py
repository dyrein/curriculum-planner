# 아티팩트용 index.html 만들기: python3 artifact/build.py <출력 폴더> [기본 시트 ID]
# 기본 시트 ID를 주면 연결한 시트가 없을 때 그 시트를 읽는다(공개 데모판).
import re, sys, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: open(os.path.join(root, p), encoding='utf-8').read()
s = rd('index.html').replace('<base target="_top">\n', '')
s = s.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>교육과정 구성</title>\n<meta name="claude:search" content="교육과정 구성: 초등 담임 교사가 구글 시트 진도표의 차시를 주간·연간 시간표에 끌어다 놓아 날짜와 교시를 정하는 편성 도구. 진도표, 평가 계획, 시수 점검, 기본시간표, 학교 시정표 설정 화면이 있고 스프레드시트처럼 선이 보이는 표 모양이다. 진도 배치판, 시간표 편성기라고도 부른다.">', 1)
dflt = '<script>window.CC_DEFAULT_SHEET = %r;</script>\n' % sys.argv[2] if len(sys.argv) > 2 else ''
s = s.replace("<?!= include('engine'); ?>", rd('engine.html')).replace("<?!= include('hwpx'); ?>", rd('hwpx.html')).replace("<?!= include('app'); ?>", dflt + rd('artifact/backend.html') + rd('app.html'))
assert '<?' not in s
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(s)
print(len(s))
