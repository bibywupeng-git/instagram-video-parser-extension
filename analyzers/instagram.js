const PLATFORM_NAME = 'instagram';
const BUTTON_ATTRIBUTE = 'data-grabclip-button';

// Button configuration constants
const PARAMS = {
  NORMAL: {
    size: '32px',
    svgSize: '22px',
    margin: {
      top: '0px',
      right: '8px',
      bottom: '20px',
      left: '8px'
    }
  },
  MINI: {
    size: '24px',
    svgSize: '18px',
    margin: {
      top: 'auto',
      right: '12px',
      bottom: 'auto',
      left: '2px'
    }
  }
};

// DOM selectors
const SELECTORS = {
  SECTION: 'section',
  HTML_DIV: 'div[class*="html-div"]',
  ARTICLE: 'article',
  SAVE_SVG: 'svg polygon[points="20 21 12 13.44 4 21 4 3 20 3 20 21"]',
  ARTICLE_PLAYING_DIV: 'article div[role="presentation"]:empty',
  VIDEO: 'video'
};


class InstagramAnalyzer extends window.BaseAnalyzer {
  constructor() {
    super(PLATFORM_NAME);
    this.observer = null;
  }


  isVideoPage(url) {
    try {
      // https://www.instagram.com/p/DLkpseLSHYU/
      // https://www.instagram.com/reel/DLkpseLSHYU/
      // https://www.instagram.com/reels/DLkpseLSHYU/
      // https://www.instagram.com/isabridal.official/reel/DQE-Q2kkWhf/

      const supportedDomains = PLATFORM_INFO.domains;
      const parsedUrl = new URL(url);
      const hostname = parsedUrl.hostname;
      const pathname = parsedUrl.pathname;
      
      const isSupported = supportedDomains.some(
        (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
      );
      if (!isSupported) {
        return false;
      }
      // 判定url需要有视频id
      return /\/(p|reel|reels)\/[A-Za-z0-9_-]+/.test(pathname);
    } catch (error) {
      console.error('Error checking Instagram video page:', error);
      return false;
    }
  }


  extractVideoPageInfo(button=null) {
    let curPageUrl = window.location.href;
    
    // If current URL isn't a video page, try to extract it
    if (!this.isVideoPage(curPageUrl)) {
      // For Instagram, we can try to get the canonical URL from meta tag
      const canonicalTag = document.querySelector('link[rel="canonical"]');
      if (canonicalTag && this.isVideoPage(canonicalTag.href)) {
        curPageUrl = canonicalTag.href;
      } 
      else
      {
        // 获取视频url
        let article = null;
        if (button) {
          article = button.closest(SELECTORS.ARTICLE);
        } else {
          const playingDiv = document.querySelector(SELECTORS.ARTICLE_PLAYING_DIV);
          if (playingDiv) {
            article = playingDiv.closest(SELECTORS.ARTICLE);
          }
        }
         
        if (article) {
          const link = article.querySelector('a[href*="/p/"]');
          if (link) {
            curPageUrl = link.href;
          } else {
            curPageUrl = "";
          }
        }
        else {
          curPageUrl = "";
        }
      }
    }

    return {
      platform: PLATFORM_NAME,
      url: curPageUrl
    };
  }


  addReelsGrabClipButton() {
    try {
      console.log("InstagramAnalyzer addReelsGrabClipButton");

      const svgs = document.querySelectorAll(SELECTORS.SAVE_SVG);
      console.log(">>>>>>>>>>>>>>>>>>>>>>svgs:", svgs);
      svgs.forEach((svg) => {
        const parentDiv = svg.closest(SELECTORS.HTML_DIV);
        if (!parentDiv) {
          console.log("No parent div found");
          return;
        };

        const toolbarDiv = parentDiv.parentElement;
        if (!toolbarDiv) {
          console.log("No toolbar div found");
          return;
        }
      
        if (toolbarDiv.querySelector(`button[${BUTTON_ATTRIBUTE}]`)) {
          console.log("GrabClip button already exists");
          return;
        }

        const button = this.createGrabClipButton(PLATFORM_INFO, PARAMS.NORMAL);
        toolbarDiv.insertBefore(button, toolbarDiv.firstChild);  
      });

      console.log("InstagramAnalyzer addReelsGrabClipButton OK.");
    } catch (error) {
      console.error("Error adding GrabClip button:", error);
    }
  }


  addReelGrabClipButton() {
    try {
      console.log("InstagramAnalyzer addReelGrabClipButton");

      const svgs = document.querySelectorAll(SELECTORS.SAVE_SVG);
      svgs.forEach((svg) => {
        let parentDiv = svg.closest(SELECTORS.SECTION);
        if (!parentDiv) {
          console.log("No parent div found");
          return;
        };

        // 必须有video
        const article = parentDiv.closest(SELECTORS.ARTICLE);
        if (article) {
          const video = article.querySelector(SELECTORS.VIDEO);
          if (!video) {
            console.log("No video found");
            return;
          }
        }

        if (parentDiv.firstChild.tagName === 'DIV') {
          parentDiv = parentDiv.firstChild;
        }
        
        if (parentDiv.querySelector(`button[${BUTTON_ATTRIBUTE}]`)) {
          console.log("GrabClip button already exists");
          return;
        }

        const button = this.createGrabClipButton(PLATFORM_INFO, PARAMS.MINI);
        parentDiv.insertBefore(button, parentDiv.firstChild);

        console.log("InstagramAnalyzer addReelGrabClipButton OK.");
      });
    } catch (error) {
      console.error("Error adding GrabClip button:", error);
    }
  }


  addGrabClipButton() {
    const curPageUrl = window.location.href;
    if (!curPageUrl || !curPageUrl.startsWith('http')) {
      return {
        ret: false,
        selectors:[]
      };
    }

    const parsedUrl = new URL(curPageUrl);
    const pathname = parsedUrl.pathname;
    const selectors = [];
    let ret = true;
    if (pathname.includes('/reels/')) {
      this.addReelsGrabClipButton();
      selectors.push(SELECTORS.HTML_DIV);
      selectors.push(SELECTORS.SECTION);
    }
    else if (pathname.includes('/reel/') || pathname.includes('/p/') || pathname === '/') {
      this.addReelGrabClipButton();
      selectors.push(SELECTORS.SECTION);
    }
    else {
      console.log("Not supported Instagram page:", curPageUrl);
      return {
        ret: false,
        selectors: []
      };
    }
    return {
      ret: ret,
      selectors: selectors
    }
  }

  /**
   * 插入下载按钮
   * @returns {Promise<void>}
   */
  insertDownloadButton() {
    console.log("InstagramAnalyzer insertDownloadButton");

    const {ret, selectors} = this.addGrabClipButton()
    if (!ret) {
      return;
    }
    
    // 配置观察器，设置需要观察的选择器
    this.configureObserver({
      selectors: selectors
    });
    
    // 初始化MutationObserver以监听异步加载的内容
    this.initMutationObserver();
  }
}

// 导出到全局作用域
const PLATFORM_INFO = {
  name: PLATFORM_NAME,
  displayName: 'Instagram',
  domains: ['instagram.com'],
  needCookie: true,
  cookieKeys: [
    {
      name: "sessionid",
      paramName: "sessionid",
    },
  ],
  analyzer: InstagramAnalyzer,
};
window.PLATFORMS = {
  ...window.PLATFORMS,
    [PLATFORM_NAME]: PLATFORM_INFO,
};
