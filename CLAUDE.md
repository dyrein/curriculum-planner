# 교육과정 구성
- `index`, `engine`, `hwpx`, `app`, `artifact/backend`를 고치면 `python3 artifact/build.py artifact/dist`로 합친 파일을 다시 만든다. 확인: `bash scripts/check.sh`
- main에 올려도 앱스 스크립트판은 바뀌지 않는다. 사용자가 편집기에 붙여 넣고 새 버전으로 배포해야 한다. 고친 파일 이름을 보고에 적는다.
- `Code.gs`와 `artifact/backend.html`은 같은 일을 하는 두 판이다. 시트 읽기·쓰기를 바꾸면 둘 다 고친다.
- 새 기능은 개발용 아티팩트에 먼저 넣는다. 사용자가 옮기라고 할 때 이 저장소에 합친다.
- 시트에 쓰기 전에 행의 과목과 학습주제가 그대로인지 보는 검사를 빼지 않는다. 남의 칸을 덮어쓰지 않게 하는 장치다.
