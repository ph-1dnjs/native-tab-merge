# Native Tab Merge 1.1

상태 표시줄의 **Merge** 또는 **⌘⌥⇧M**으로 현재 창에 프로젝트 창을 합칩니다. 단축키를 변경하려면 ⌘K ⌘S에서 `nativeTabMerge.merge`를 검색하세요. 상태 표시줄을 우클릭하면 버튼을 숨기거나 다시 표시할 수 있습니다.

기본 모드는 macOS의 window.nativeTabs가 켜져 있을 때 작동합니다. 시작 후 25초 안에 복원된 창을 자동으로 병합하며, 뒤늦게 열린 창도 병합될 수 있습니다. 사용자가 설정한 window.title이 없으면 폴더명을 기본으로 표시합니다.

## 선택 기능 · 프로젝트 탭 색상

상태 표시줄의 색상 아이콘 또는 ⌘⇧P → Native Tab Merge: 프로젝트 탭 색상 테마 적용을 선택합니다. 경고를 읽고 백업 후 적용을 선택한 경우에만 설치 파일이 바뀝니다. 적용 완료 메시지가 표시된 경우에만 작업을 저장하고 ⌘Q로 종료 후 다시 엽니다. 상단 탭 오른쪽 스포이드로 원하는 픽셀을 선택합니다. Esc는 취소입니다. 탭 배경, 글자, 구분선에 색조를 적용하고 편집기 테마는 유지합니다. 탭을 드래그해 순서를 바꾸고, 밖으로 끌어 창으로 분리할 수 있습니다.

이 기능은 macOS VS Code 1.103.1 특정 빌드의 main.js와 workbench.desktop.main.js를 백업 후 변경합니다. 이전 버전에서 창 포커스 반복 문제가 발생했습니다. 새 버전은 포커스에 반응해 창을 다시 열지 않습니다. 무결성 경고나 업데이트 시 변경 손실, 쓰기 권한 오류가 있을 수 있습니다. 읽기 전용 임시 경로에서 실행 중이면 /Applications의 VS Code 설치본을 대상으로 하며, 원본 해시가 일치해야 합니다. 오류가 표시되면 재실행하지 말고 기본 모드를 유지하세요.

## 복구

색상 기능을 적용했다면 확장 삭제 전에 **Native Tab Merge: 기본 프로젝트 탭으로 복구**를 실행하세요. 확장 제거만으로는 설치 파일이 복구되지 않습니다. VS Code가 열리지 않는 경우에는 완전히 종료하고 Node.js가 설치된 터미널에서 아래 명령으로 기본 설치 경로의 백업을 복구합니다.

```sh
node "$HOME/.vscode/extensions/local-una.native-tab-merge-1.1.0/patch.cjs" restore
```

## 다른 컴퓨터에서 개발하기

Node.js 20 이상과 Python 3.9 이상을 준비합니다. 별도 패키지 설치는 필요 없습니다.

```sh
git clone git@github.com:ph-1dnjs/native-tab-merge.git
cd native-tab-merge
node --test test/*.cjs
python3 scripts/package.py
```

개인 SSH 별칭을 사용하는 경우 클론 주소의 github.com을 해당 별칭으로 바꾸세요.
생성된 `native-tab-merge-1.1.0.vsix`는 VS Code의 **Extensions: Install from VSIX...** 명령으로 설치합니다.
개발 중에는 이 폴더를 VS Code에서 열고 F5로 Extension Development Host를 실행할 수 있습니다.
테스트는 모의 창으로 시작 시 병합, 포커스 반복 방지, 탭 그룹 동작을 검사합니다. 실제 화면은 macOS에서 별도로 확인하세요.

- `extension.js`와 `package.json`에서 명령, 단축키, 상태 표시줄, 시작 시 병합을 관리합니다.
- `patch.cjs`는 지원 빌드 검사와 설치 파일 백업 및 복구를 담당합니다.
- `tabs-main.js`, `groups.cjs`, `tabs-ui.js`는 커스텀 창 그룹과 탭 표시를 담당합니다.

이미 색상 기능을 적용했다면 기존 확장에서 먼저 원본을 복구하고 재시작한 다음 새 버전을 설치하고 테마를 다시 적용하세요. VSIX 재설치만으로는 앱 내부에 복사된 탭 코드가 갱신되지 않습니다.
