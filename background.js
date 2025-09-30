// 확장프로그램 설치 시 기본 설정
chrome.runtime.onInstalled.addListener(() => {
  console.log('다타이쿠 번역 개선기가 설치되었습니다.');
});

// 탭 업데이트 감지
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    // 다타이쿠 페이지인지 확인
    if (tab.url.includes('dataiku.com') || tab.url.includes('140.238.30.49:11000')) {
      // 설정 확인 후 content script에 전달
      chrome.storage.sync.get(['isActive', 'glossaryData'], (result) => {
        if (result.isActive) {
          chrome.tabs.sendMessage(tabId, {
            action: 'toggle',
            isActive: result.isActive,
            glossaryData: result.glossaryData || []
          }).catch(() => {
            // 메시지 전송 실패 시 무시 (페이지가 아직 로드되지 않은 경우)
          });
        }
      });
    }
  }
});