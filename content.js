// 번역 개선 상태
let isTranslationActive = false;
let glossaryMap = new Map();
let observer = null;

// Dataiku 페이지 확인
function isDataikuPage() {
  const url = window.location.href;
  return url.includes('dataiku.com') || url.includes('140.238.30.49:11000');
}

// Google 번역기 font 태그 처리
function handleGoogleTranslateFonts() {
  const fontTags = document.querySelectorAll('font[dir="auto"]');
  console.log(`Dataiku 번역: Google 번역 font 태그 ${fontTags.length}개 발견`);
  
  fontTags.forEach(font => {
    if (font.textContent === '배우다') {
      font.textContent = '학습공간';
      console.log('Dataiku 번역: Google 번역 font 태그 "배우다" → "학습공간" 변경');
    }
  });
}

// 초기화
(async function init() {
  console.log('Dataiku 번역 개선기: 스크립트 로드됨');
  console.log('현재 URL:', window.location.href);
  
  // Dataiku 페이지가 아니면 실행하지 않음
  if (!isDataikuPage()) {
    console.log('Dataiku 번역 개선기: Dataiku 페이지가 아님, 종료');
    return;
  }
  
  console.log('Dataiku 번역 개선기: 초기화 시작');
  
  try {
    const result = await chrome.storage.sync.get(['isActive', 'glossaryData']);
    isTranslationActive = result.isActive || false;
    console.log('저장된 설정:', result);
    
    updateGlossaryMap(result.glossaryData || []);
    
    console.log('Dataiku 번역 개선기: 활성화 상태 =', isTranslationActive);
    console.log('글로서리 크기:', glossaryMap.size);
    
    if (isTranslationActive) {
      startTranslationImprovement();
    } else {
      console.log('Dataiku 번역 개선기: 비활성화 상태');
    }
  } catch (error) {
    console.error('Dataiku 번역 개선기 초기화 오류:', error);
  }
})();

// 글로서리 맵 업데이트
function updateGlossaryMap(glossaryData) {
  glossaryMap.clear();
  glossaryData.forEach(item => {
    if (item.original && item.translation) {
      // 한글은 대소문자 변환하지 않음
      const key = /[가-힣]/.test(item.original) ? item.original : item.original.toLowerCase();
      glossaryMap.set(key, item.translation);
    }
  });
  
  // 디버깅용 로그
  console.log('Dataiku 번역 개선기: 글로서리 업데이트됨', Array.from(glossaryMap.entries()));
}

// 번역 개선 시작
function startTranslationImprovement() {
  // 기존 observer 정리
  if (observer) {
    observer.disconnect();
  }
  
  // Angular 앱 로딩 대기 후 번역 적용
  waitForAngularAndTranslate();
  
  // DOM 변화 감지 (Angular SPA 대응)
  observer = new MutationObserver((mutations) => {
    let shouldTranslate = false;
    
    mutations.forEach((mutation) => {
      // 텍스트 변경 감지
      if (mutation.type === 'characterData') {
        shouldTranslate = true;
      }
      
      // 새로운 노드 추가 감지
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          // translate 속성이 있는 요소가 추가되면 즉시 처리
          if (node.hasAttribute && node.hasAttribute('translate')) {
            setTimeout(() => processElementText(node), 100);
          }
          shouldTranslate = true;
        }
      });
    });
    
    if (shouldTranslate) {
      // 디바운싱으로 성능 최적화
      clearTimeout(window.translationTimeout);
      window.translationTimeout = setTimeout(() => {
        improveTranslations(document.body);
      }, 300);
    }
  });
  
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true
  });
}

// Angular 로딩 대기 및 번역 적용
function waitForAngularAndTranslate() {
  let attempts = 0;
  const maxAttempts = 20;
  
  function checkAndTranslate() {
    attempts++;
    
    // Angular 요소들이 로드되었는지 확인
    const angularElements = document.querySelectorAll('[translate], ng2-home-page, [_ngcontent]');
    
    if (angularElements.length > 0 || attempts >= maxAttempts) {
      console.log('Dataiku 번역 개선기: Angular 앱 감지됨, 번역 시작');
      improveTranslations(document.body);
      
      // 추가로 몇 번 더 시도 (동적 로딩 대응)
      setTimeout(() => {
        improveTranslations(document.body);
        forceTranslateLearn();
        handleGoogleTranslateFonts();
      }, 1000);
      setTimeout(() => {
        improveTranslations(document.body);
        forceTranslateLearn();
        handleGoogleTranslateFonts();
      }, 3000);
      setTimeout(() => {
        forceTranslateLearn();
        handleGoogleTranslateFonts();
      }, 5000);
      
      // 지속적인 감시 (Google 번역기는 나중에 적용될 수 있음)
      setInterval(() => {
        if (isTranslationActive) {
          handleGoogleTranslateFonts();
          forceTranslateLearn();
        }
      }, 2000);
    } else {
      setTimeout(checkAndTranslate, 500);
    }
  }
  
  checkAndTranslate();
}

// '배우다' 강제 번역 함수 (단순화)
function forceTranslateLearn() {
  console.log('Dataiku 번역: 강제 번역 함수 실행 중...');
  
  // 1. 모든 요소에서 textContent 확인
  const allElements = document.querySelectorAll('*');
  let changeCount = 0;
  
  allElements.forEach(el => {
    if (el.textContent === '배우다') {
      el.textContent = '학습공간';
      changeCount++;
      console.log('Dataiku 번역: 요소 텍스트 변경됨 -', el.tagName);
    }
  });
  
  // 2. 특별히 font 태그 처리
  const fontTags = document.querySelectorAll('font');
  fontTags.forEach(font => {
    if (font.textContent === '배우다') {
      font.textContent = '학습공간';
      changeCount++;
      console.log('Dataiku 번역: font 태그 변경됨');
    }
  });
  
  // 3. 모든 텍스트 노드 직접 처리
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    null,
    false
  );
  
  let node;
  while (node = walker.nextNode()) {
    if (node.textContent.trim() === '배우다') {
      node.textContent = '학습공간';
      changeCount++;
      console.log('Dataiku 번역: 텍스트 노드 변경됨');
    }
  }
  
  console.log(`Dataiku 번역: 총 ${changeCount}개 요소 변경됨`);
}

// 번역 개선 중지
function stopTranslationImprovement() {
  if (observer) {
    observer.disconnect();
    observer = null;
  }
}

// 번역 개선 적용
function improveTranslations(element) {
  if (!isTranslationActive || glossaryMap.size === 0) return;
  
  // 모든 요소에서 '배우다' 텍스트 찾아서 강제 번역
  const allElements = element.querySelectorAll('*');
  allElements.forEach(el => {
    if (el.textContent && el.textContent.includes('배우다')) {
      processElementText(el);
    }
  });
  
  // Angular translate 속성이 있는 요소들을 우선 처리
  const translateElements = element.querySelectorAll('[translate]');
  translateElements.forEach(el => {
    processElementText(el);
  });
  
  // 일반 텍스트 노드들 처리
  const walker = document.createTreeWalker(
    element,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode: function(node) {
        // 스크립트, 스타일 태그 제외
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        
        const tagName = parent.tagName.toLowerCase();
        if (['script', 'style', 'noscript'].includes(tagName)) {
          return NodeFilter.FILTER_REJECT;
        }
        
        // 입력 필드 제외
        if (['input', 'textarea'].includes(tagName)) {
          return NodeFilter.FILTER_REJECT;
        }
        
        // 텍스트가 있는 노드만 처리
        return node.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    }
  );
  
  const textNodes = [];
  let node;
  while (node = walker.nextNode()) {
    textNodes.push(node);
  }
  
  textNodes.forEach(textNode => {
    processTextNode(textNode);
  });
}

// 요소의 텍스트 처리
function processElementText(element) {
  const originalText = element.textContent;
  let hasChanges = false;
  
  glossaryMap.forEach((translation, original) => {
    const isKorean = /[가-힣]/.test(original);
    
    if (isKorean) {
      if (originalText.includes(original)) {
        // textContent로 직접 교체 (HTML 구조 무시하고 텍스트만)
        element.textContent = originalText.replaceAll(original, translation);
        hasChanges = true;
        console.log(`Dataiku 번역: "${original}" → "${translation}"`);
      }
    } else {
      const regex = new RegExp(`\\b${escapeRegExp(original)}\\b`, 'gi');
      if (regex.test(originalText)) {
        element.textContent = originalText.replace(regex, translation);
        hasChanges = true;
        console.log(`Dataiku 번역: "${original}" → "${translation}"`);
      }
    }
  });
}

// 텍스트 노드 처리
function processTextNode(textNode) {
  let text = textNode.textContent;
  let hasChanges = false;
  
  glossaryMap.forEach((translation, original) => {
    const isKorean = /[가-힣]/.test(original);
    
    if (isKorean) {
      if (text.includes(original)) {
        text = text.replaceAll(original, translation);
        hasChanges = true;
      }
    } else {
      const regex = new RegExp(`\\b${escapeRegExp(original)}\\b`, 'gi');
      if (regex.test(text)) {
        text = text.replace(regex, translation);
        hasChanges = true;
      }
    }
  });
  
  if (hasChanges) {
    textNode.textContent = text;
    console.log(`Dataiku 번역: "${textNode.textContent}" → "${text}"`);
  }
}

// 정규식 특수문자 이스케이프
function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// 메시지 리스너
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Dataiku 페이지가 아니면 처리하지 않음
  if (!isDataikuPage()) {
    return;
  }
  
  if (message.action === 'toggle') {
    isTranslationActive = message.isActive;
    updateGlossaryMap(message.glossaryData || []);
    
    if (isTranslationActive) {
      startTranslationImprovement();
    } else {
      stopTranslationImprovement();
      // 페이지 새로고침으로 원래 텍스트 복원
      location.reload();
    }
  }
});

// 페이지 로드 완료 후 번역 적용
if (isDataikuPage()) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      if (isTranslationActive) {
        setTimeout(() => improveTranslations(document.body), 1000);
      }
    });
  } else {
    if (isTranslationActive) {
      setTimeout(() => improveTranslations(document.body), 1000);
    }
  }
}