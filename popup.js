// 기본 글로서리 데이터
const defaultGlossary = [
  { original: 'Home', translation: '홈' },
  { original: 'Dashboard', translation: '대시보드' },
  { original: 'Project', translation: '프로젝트' },
  { original: 'Dataset', translation: '데이터셋' },
  { original: 'Recipe', translation: '레시피' },
  { original: 'Flow', translation: '플로우' },
  { original: 'Model', translation: '모델' },
  { original: 'Scenario', translation: '시나리오' },
  { original: 'Notebook', translation: '노트북' },
  { original: 'Analysis', translation: '분석' },
  { original: '배우다', translation: '학습공간' },
  { original: 'Learn', translation: '학습공간' }
];

let isActive = false;
let glossaryData = [];

// 초기화
document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  updateUI();
  setupEventListeners();
});

// 설정 로드
async function loadSettings() {
  const result = await chrome.storage.sync.get(['isActive', 'glossaryData']);
  isActive = result.isActive || false;
  
  // 기존 데이터가 있으면 사용하되, '배우다' 매핑이 없으면 추가
  if (result.glossaryData && Array.isArray(result.glossaryData)) {
    glossaryData = result.glossaryData;
    
    // '배우다' → '학습공간' 매핑이 있는지 확인
    const hasLearnMapping = glossaryData.some(item => 
      item.original === '배우다' || item.original === 'Learn'
    );
    
    if (!hasLearnMapping) {
      // 없으면 추가
      glossaryData.push({ original: '배우다', translation: '학습공간' });
      glossaryData.push({ original: 'Learn', translation: '학습공간' });
      await saveSettings();
    }
  } else {
    // 데이터가 없으면 기본값 사용
    glossaryData = defaultGlossary;
    await saveSettings();
  }
}

// 설정 저장
async function saveSettings() {
  await chrome.storage.sync.set({
    isActive: isActive,
    glossaryData: glossaryData
  });
}

// UI 업데이트
function updateUI() {
  const toggleBtn = document.getElementById('toggleBtn');
  const status = document.getElementById('status');
  
  if (isActive) {
    toggleBtn.textContent = '번역 개선 비활성화';
    toggleBtn.classList.remove('disabled');
    status.textContent = '활성화됨';
    status.className = 'status active';
  } else {
    toggleBtn.textContent = '번역 개선 활성화';
    toggleBtn.classList.add('disabled');
    status.textContent = '비활성화됨';
    status.className = 'status inactive';
  }
  
  renderGlossary();
}

// 글로서리 렌더링
function renderGlossary() {
  const glossaryList = document.getElementById('glossaryList');
  glossaryList.innerHTML = '';
  
  glossaryData.forEach((item, index) => {
    const div = document.createElement('div');
    div.className = 'glossary-item';
    div.innerHTML = `
      <input type="text" class="glossary-input" placeholder="원문" value="${item.original}" data-index="${index}" data-type="original">
      <input type="text" class="glossary-input" placeholder="번역" value="${item.translation}" data-index="${index}" data-type="translation">
      <button class="remove-btn" data-index="${index}">삭제</button>
    `;
    glossaryList.appendChild(div);
  });
}

// 파일 다운로드 함수
function downloadFile(content, filename, contentType) {
  const blob = new Blob([content], { type: contentType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// JSON 내보내기
function exportToJson() {
  const jsonContent = JSON.stringify(glossaryData, null, 2);
  downloadFile(jsonContent, 'glossary.json', 'application/json');
}

// JSON 파일 가져오기
function importFile(file) {
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const content = e.target.result;
      const importedData = JSON.parse(content);
      
      // 데이터 검증
      if (Array.isArray(importedData) && importedData.every(item => 
        item.hasOwnProperty('original') && item.hasOwnProperty('translation')
      )) {
        glossaryData = importedData;
        saveSettings();
        renderGlossary();
        alert('JSON 파일을 성공적으로 가져왔습니다!');
      } else {
        alert('JSON 파일 형식이 올바르지 않습니다.');
      }
    } catch (error) {
      alert('JSON 파일을 읽는 중 오류가 발생했습니다: ' + error.message);
    }
  };
  reader.readAsText(file);
}

// 이벤트 리스너 설정
function setupEventListeners() {
  // 토글 버튼
  document.getElementById('toggleBtn').addEventListener('click', async () => {
    isActive = !isActive;
    await saveSettings();
    updateUI();
    
    // 현재 탭에 메시지 전송
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    chrome.tabs.sendMessage(tab.id, { 
      action: 'toggle', 
      isActive: isActive,
      glossaryData: glossaryData 
    });
  });
  
  // 파일 관리 버튼들
  document.getElementById('exportJson').addEventListener('click', exportToJson);
  
  document.getElementById('importBtn').addEventListener('click', () => {
    document.getElementById('importFile').click();
  });
  
  document.getElementById('importFile').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      importFile(file);
    }
  });
  
  document.getElementById('resetGlossary').addEventListener('click', () => {
    if (confirm('글로서리를 초기 상태로 되돌리시겠습니까?')) {
      glossaryData = [...defaultGlossary];
      saveSettings();
      renderGlossary();
    }
  });
  
  // 글로서리 추가
  document.getElementById('addGlossary').addEventListener('click', () => {
    glossaryData.push({ original: '', translation: '' });
    renderGlossary();
  });
  
  // 글로서리 수정/삭제 (이벤트 위임)
  document.getElementById('glossaryList').addEventListener('input', (e) => {
    if (e.target.classList.contains('glossary-input')) {
      const index = parseInt(e.target.dataset.index);
      const type = e.target.dataset.type;
      glossaryData[index][type] = e.target.value;
      saveSettings();
    }
  });
  
  document.getElementById('glossaryList').addEventListener('click', (e) => {
    if (e.target.classList.contains('remove-btn')) {
      const index = parseInt(e.target.dataset.index);
      glossaryData.splice(index, 1);
      renderGlossary();
      saveSettings();
    }
  });
}