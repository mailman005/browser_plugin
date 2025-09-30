/**
 * 범용 웹 번역 엔진
 * 모든 웹사이트에서 사용 가능한 커스텀 번역 시스템
 */

class UniversalWebTranslator {
  constructor(config = {}) {
    this.config = {
      domain: config.domain || window.location.hostname,
      glossary: config.glossary || new Map(),
      framework: config.framework || 'auto',
      selectors: config.selectors || {},
      timing: config.timing || 'auto',
      debug: config.debug || false
    };
    
    this.isActive = false;
    this.observer = null;
    this.framework = null;
    
    this.init();
  }

  /**
   * 프레임워크 자동 감지
   */
  detectFramework() {
    const detectors = {
      angular: () => {
        return !!(window.ng || 
                 window.getAllAngularRootElements ||
                 document.querySelector('[ng-version]') ||
                 document.querySelector('[_ngcontent]'));
      },
      react: () => {
        return !!(window.React || 
                 document.querySelector('[data-reactroot]') ||
                 document.querySelector('[data-react-]') ||
                 window._reactInternalInstance);
      },
      vue: () => {
        return !!(window.Vue || 
                 document.querySelector('[data-v-]') ||
                 document.querySelector('[v-]'));
      },
      jquery: () => {
        return !!(window.jQuery || window.$);
      }
    };

    for (const [name, detector] of Object.entries(detectors)) {
      if (detector()) {
        this.framework = name;
        this.log(`Framework detected: ${name}`);
        return name;
      }
    }
    
    this.framework = 'vanilla';
    this.log('No framework detected, using vanilla JS');
    return 'vanilla';
  }

  /**
   * 프레임워크별 최적 타이밍 계산
   */
  getOptimalTiming() {
    const timings = {
      angular: {
        initial: 2000,    // Angular 부트스트랩 대기
        retry: [1000, 3000, 5000],
        interval: 2000
      },
      react: {
        initial: 1000,    // React 렌더링 대기
        retry: [500, 2000, 4000],
        interval: 1500
      },
      vue: {
        initial: 1000,    // Vue 마운트 대기
        retry: [500, 2000],
        interval: 1500
      },
      vanilla: {
        initial: 500,     // 일반 DOM 로딩 대기
        retry: [1000, 2000],
        interval: 1000
      }
    };

    return timings[this.framework] || timings.vanilla;
  }

  /**
   * 번역 규칙 로드
   */
  loadGlossary(glossaryData) {
    this.config.glossary.clear();
    
    if (Array.isArray(glossaryData)) {
      glossaryData.forEach(item => {
        if (item.original && item.translation) {
          const key = this.isKorean(item.original) ? item.original : item.original.toLowerCase();
          this.config.glossary.set(key, item.translation);
        }
      });
    }
    
    this.log(`Glossary loaded: ${this.config.glossary.size} entries`);
  }

  /**
   * 한글 여부 확인
   */
  isKorean(text) {
    return /[가-힣]/.test(text);
  }

  /**
   * 번역 적용
   */
  applyTranslations(element = document.body) {
    if (!this.isActive || this.config.glossary.size === 0) return;

    this.log('Applying translations...');

    // 1. 프레임워크별 특수 처리
    this.handleFrameworkSpecific(element);

    // 2. 일반 텍스트 노드 처리
    this.processTextNodes(element);

    // 3. Google 번역기 태그 처리
    this.handleGoogleTranslate(element);

    // 4. 커스텀 선택자 처리
    this.handleCustomSelectors(element);
  }

  /**
   * 프레임워크별 특수 처리
   */
  handleFrameworkSpecific(element) {
    switch (this.framework) {
      case 'angular':
        // Angular i18n 속성 처리
        const translateElements = element.querySelectorAll('[translate]');
        translateElements.forEach(el => this.processElement(el));
        break;
        
      case 'react':
        // React 컴포넌트 처리
        const reactElements = element.querySelectorAll('[data-react-]');
        reactElements.forEach(el => this.processElement(el));
        break;
        
      case 'vue':
        // Vue 컴포넌트 처리
        const vueElements = element.querySelectorAll('[data-v-]');
        vueElements.forEach(el => this.processElement(el));
        break;
    }
  }

  /**
   * 텍스트 노드 처리
   */
  processTextNodes(element) {
    const walker = document.createTreeWalker(
      element,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: (node) => {
          const parent = node.parentElement;
          if (!parent) return NodeFilter.FILTER_REJECT;
          
          const tagName = parent.tagName.toLowerCase();
          if (['script', 'style', 'noscript', 'input', 'textarea'].includes(tagName)) {
            return NodeFilter.FILTER_REJECT;
          }
          
          return node.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        }
      }
    );

    const textNodes = [];
    let node;
    while (node = walker.nextNode()) {
      textNodes.push(node);
    }

    textNodes.forEach(textNode => this.processTextNode(textNode));
  }

  /**
   * 개별 텍스트 노드 처리
   */
  processTextNode(textNode) {
    let text = textNode.textContent;
    let hasChanges = false;

    this.config.glossary.forEach((translation, original) => {
      if (this.isKorean(original)) {
        if (text.includes(original)) {
          text = text.replaceAll(original, translation);
          hasChanges = true;
        }
      } else {
        const regex = new RegExp(`\\b${this.escapeRegExp(original)}\\b`, 'gi');
        if (regex.test(text)) {
          text = text.replace(regex, translation);
          hasChanges = true;
        }
      }
    });

    if (hasChanges) {
      textNode.textContent = text;
      this.log(`Text translated: "${textNode.textContent}" → "${text}"`);
    }
  }

  /**
   * 요소 처리
   */
  processElement(element) {
    const originalText = element.textContent;
    let hasChanges = false;

    this.config.glossary.forEach((translation, original) => {
      if (this.isKorean(original)) {
        if (originalText.includes(original)) {
          element.textContent = originalText.replaceAll(original, translation);
          hasChanges = true;
        }
      } else {
        const regex = new RegExp(`\\b${this.escapeRegExp(original)}\\b`, 'gi');
        if (regex.test(originalText)) {
          element.textContent = originalText.replace(regex, translation);
          hasChanges = true;
        }
      }
    });

    if (hasChanges) {
      this.log(`Element translated: "${originalText}" → "${element.textContent}"`);
    }
  }

  /**
   * Google 번역기 처리
   */
  handleGoogleTranslate(element) {
    const fontTags = element.querySelectorAll('font[dir="auto"]');
    fontTags.forEach(font => {
      this.config.glossary.forEach((translation, original) => {
        if (font.textContent === original) {
          font.textContent = translation;
          this.log(`Google Translate font processed: "${original}" → "${translation}"`);
        }
      });
    });
  }

  /**
   * 커스텀 선택자 처리
   */
  handleCustomSelectors(element) {
    Object.entries(this.config.selectors).forEach(([selector, rules]) => {
      const elements = element.querySelectorAll(selector);
      elements.forEach(el => {
        Object.entries(rules).forEach(([original, translation]) => {
          if (el.textContent.includes(original)) {
            el.textContent = el.textContent.replace(new RegExp(original, 'g'), translation);
            this.log(`Custom selector processed: ${selector} "${original}" → "${translation}"`);
          }
        });
      });
    });
  }

  /**
   * DOM 변화 감지 시작
   */
  startObserver() {
    if (this.observer) {
      this.observer.disconnect();
    }

    const timing = this.getOptimalTiming();

    this.observer = new MutationObserver((mutations) => {
      let shouldTranslate = false;

      mutations.forEach((mutation) => {
        if (mutation.type === 'characterData') {
          shouldTranslate = true;
        }

        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            shouldTranslate = true;
          }
        });
      });

      if (shouldTranslate) {
        clearTimeout(this.translationTimeout);
        this.translationTimeout = setTimeout(() => {
          this.applyTranslations(document.body);
        }, 300);
      }
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });

    // 주기적 번역 (프레임워크별 최적화)
    this.intervalId = setInterval(() => {
      if (this.isActive) {
        this.applyTranslations(document.body);
      }
    }, timing.interval);
  }

  /**
   * 번역 시작
   */
  start() {
    this.isActive = true;
    this.log('Translation started');

    const timing = this.getOptimalTiming();

    // 초기 번역
    setTimeout(() => {
      this.applyTranslations(document.body);
    }, timing.initial);

    // 재시도 번역
    timing.retry.forEach(delay => {
      setTimeout(() => {
        this.applyTranslations(document.body);
      }, delay);
    });

    // DOM 감지 시작
    this.startObserver();
  }

  /**
   * 번역 중지
   */
  stop() {
    this.isActive = false;
    
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.log('Translation stopped');
  }

  /**
   * 초기화
   */
  init() {
    this.detectFramework();
    this.log(`Universal Web Translator initialized for ${this.config.domain}`);
  }

  /**
   * 정규식 이스케이프
   */
  escapeRegExp(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * 디버그 로그
   */
  log(message) {
    if (this.config.debug) {
      console.log(`[UniversalTranslator] ${message}`);
    }
  }
}

// 사용 예시
/*
const translator = new UniversalWebTranslator({
  domain: 'salesforce.com',
  debug: true,
  selectors: {
    '.slds-button': { 'Save': '저장', 'Cancel': '취소' },
    '.slds-modal__header': { 'Edit': '편집' }
  }
});

translator.loadGlossary([
  { original: 'Opportunity', translation: '영업기회' },
  { original: 'Account', translation: '고객사' },
  { original: 'Lead', translation: '리드' }
]);

translator.start();
*/

// Export for use in extensions
if (typeof module !== 'undefined' && module.exports) {
  module.exports = UniversalWebTranslator;
}